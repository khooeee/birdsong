//! Birdsong on Mira glasses: session list, latest replies and approvals.
//! The phone companion does networking; this half only draws and handles input.

#![no_std]
#![forbid(unsafe_code)]

use miralib::draw::{Align, Font, Frame, Rect, TextStyle};
use miralib::draw::text::wrap;
use miralib::input::Event;
use miralib::{App, audio, input, phone, shell, time};

const MAX_SESSIONS: usize = 8;
const TITLE: usize = 48;
const BODY: usize = 720;
const WRAPPED: usize = 1024;
const PROMPT: usize = 160;
const OPT: usize = 36;
const MAX_OPTS: usize = 4;

#[derive(Clone, Copy, PartialEq)]
enum Screen { List, Detail, Decide, Notice }

#[derive(Clone, Copy)]
struct Buf<const N: usize> { bytes: [u8; N], len: usize }
impl<const N: usize> Buf<N> {
    const fn new() -> Self { Self { bytes: [0; N], len: 0 } }
    fn set(&mut self, text: &[u8]) { self.len = text.len().min(N); self.bytes[..self.len].copy_from_slice(&text[..self.len]); }
    fn append(&mut self, text: &[u8]) { let n = text.len().min(N - self.len); self.bytes[self.len..self.len + n].copy_from_slice(&text[..n]); self.len += n; }
    fn text(&self) -> &[u8] { &self.bytes[..self.len] }
}

#[derive(Clone, Copy)]
struct Session { status: u8, waiting: bool, title: Buf<TITLE> }
const EMPTY_SESSION: Session = Session { status: b'i', waiting: false, title: Buf::new() };

struct Birdsong {
    screen: Screen,
    sessions: [Session; MAX_SESSIONS],
    count: usize,
    selected: usize,
    detail_title: Buf<TITLE>,
    detail_status: u8,
    body: Buf<BODY>,
    wrapped: Buf<WRAPPED>,
    scroll: usize,
    decide_kind: u8, // b'P' permission, b'Q' question
    prompt: Buf<PROMPT>,
    options: [Buf<OPT>; MAX_OPTS],
    option_count: usize,
    option_selected: usize,
    notice: Buf<PROMPT>,
    pending: Buf<64>,
    has_pending: bool,
}

impl Birdsong {
    fn queue(&mut self, message: &[u8]) { self.pending.set(message); self.has_pending = true; }
    fn queue_index(&mut self, prefix: &[u8], index: usize) {
        let mut msg = [0u8; 64];
        msg[..prefix.len()].copy_from_slice(prefix);
        let mut digits = [0u8; 10];
        let d = miralib::draw::text::decimal(index as u32, &mut digits).as_bytes();
        msg[prefix.len()..prefix.len() + d.len()].copy_from_slice(d);
        self.queue(&msg[..prefix.len() + d.len()]);
    }
    fn rewrap(&mut self) {
        let mut out = [0u8; WRAPPED];
        let n = wrap(Font::Size18, self.body.text(), 600, &mut out);
        self.wrapped.set(&out[..n]);
        self.scroll = 0;
    }
    fn line(&self, index: usize) -> &[u8] {
        let text = self.wrapped.text();
        let mut start = 0;
        for _ in 0..index {
            match text[start..].iter().position(|&b| b == b'\n') {
                Some(p) => start += p + 1,
                None => return b"",
            }
        }
        let end = text[start..].iter().position(|&b| b == b'\n').map_or(text.len(), |p| start + p);
        &text[start..end]
    }
    fn line_count(&self) -> usize {
        if self.wrapped.len == 0 { return 1; }
        1 + self.wrapped.text().iter().filter(|&&b| b == b'\n').count()
    }

    fn draw(&self) {
        let mut frame = Frame::begin();
        match self.screen {
            Screen::List => self.draw_list(&mut frame),
            Screen::Detail => self.draw_detail(&mut frame),
            Screen::Decide => self.draw_decide(&mut frame),
            Screen::Notice => self.draw_notice(&mut frame),
        }
        frame.present();
    }
    fn draw_list(&self, frame: &mut Frame) {
        frame.text(b"Birdsong", Rect::new(20, 14, 400, 32), TextStyle::new(Font::Size32));
        frame.text(b"Sessions", Rect::new(430, 22, 190, 24), TextStyle::new(Font::Size18).gray(8).align(Align::Right));
        if self.count == 0 {
            frame.text(b"No sessions yet.\nPair on the phone, then hold to refresh.", Rect::new(20, 120, 600, 72), TextStyle::new(Font::Size18).gray(10));
        }
        for i in 0..self.count {
            let y = 64 + (i as i32) * 50;
            if i == self.selected { frame.fill_round_rect(Rect::new(12, y - 4, 616, 44), 8, 4); }
            let s = &self.sessions[i];
            let marker: &[u8] = if s.waiting { b"! " } else if s.status == b'r' { b"> " } else { b"  " };
            let mut row = [0u8; TITLE + 4];
            row[..2].copy_from_slice(marker);
            row[2..2 + s.title.len].copy_from_slice(s.title.text());
            frame.text(&row[..2 + s.title.len], Rect::new(24, y + 4, 560, 24), TextStyle::new(Font::Size24));
        }
        frame.text(b"Swipe: choose   Tap: open   Hold: refresh", Rect::new(20, 448, 600, 20), TextStyle::new(Font::Size18).gray(7));
        shell::set_cursor(620, 64 + (self.selected as i32) * 50 + 16, self.count > 0);
    }
    fn draw_detail(&self, frame: &mut Frame) {
        frame.text(self.detail_title.text(), Rect::new(20, 14, 600, 28), TextStyle::new(Font::Size24));
        let status: &[u8] = match self.detail_status { b'r' => b"Running", b'e' => b"Error", b'w' => b"Waiting for you", _ => b"Idle" };
        frame.text(status, Rect::new(20, 46, 300, 22), TextStyle::new(Font::Size18).gray(9));
        for row in 0..13 {
            let line = self.line(self.scroll + row);
            if !line.is_empty() { frame.text(line, Rect::new(20, 78 + (row as i32) * 24, 600, 22), TextStyle::new(Font::Size18)); }
        }
        let hint: &[u8] = if self.detail_status == b'w' { b"Swipe: read   Tap: answer   Hold: dictate   " } else { b"Swipe: read   Tap: back   Hold: dictate" };
        frame.text(hint, Rect::new(20, 448, 600, 20), TextStyle::new(Font::Size18).gray(7));
        shell::set_cursor(0, 0, false);
    }
    fn draw_decide(&self, frame: &mut Frame) {
        let heading: &[u8] = if self.decide_kind == b'P' { b"Approve this?" } else { b"Answer this?" };
        frame.text(heading, Rect::new(20, 14, 600, 32), TextStyle::new(Font::Size32));
        let mut out = [0u8; 512];
        let n = wrap(Font::Size18, self.prompt.text(), 600, &mut out);
        frame.text(&out[..n], Rect::new(20, 60, 600, 96), TextStyle::new(Font::Size18).gray(11));
        if self.option_count == 0 {
            frame.text(b"Answer on the phone.", Rect::new(20, 180, 600, 24), TextStyle::new(Font::Size18));
        }
        for i in 0..self.option_count {
            let y = 180 + (i as i32) * 52;
            if i == self.option_selected { frame.fill_round_rect(Rect::new(12, y - 4, 616, 44), 8, 4); }
            frame.text(self.options[i].text(), Rect::new(24, y + 4, 560, 24), TextStyle::new(Font::Size24));
        }
        frame.text(b"Swipe: choose   Tap: confirm   Hold: back", Rect::new(20, 448, 600, 20), TextStyle::new(Font::Size18).gray(7));
        shell::set_cursor(620, 180 + (self.option_selected as i32) * 52 + 16, self.option_count > 0);
    }
    fn draw_notice(&self, frame: &mut Frame) {
        let mut out = [0u8; 512];
        let n = wrap(Font::Size24, self.notice.text(), 560, &mut out);
        frame.text(&out[..n], Rect::new(40, 180, 560, 120), TextStyle::new(Font::Size24).align(Align::Center));
        frame.text(b"Tap to continue", Rect::new(20, 448, 600, 20), TextStyle::new(Font::Size18).gray(7).align(Align::Center));
        shell::set_cursor(0, 0, false);
    }

    fn handle(&mut self, message: &str) {
        let b = message.as_bytes();
        if b.is_empty() { return; }
        // Fields are tab-separated; the phone strips tabs and newlines from text.
        let mut fields: [&[u8]; 8] = [b""; 8];
        let mut count = 0;
        let mut start = 0;
        for i in 0..=b.len() {
            if i == b.len() || b[i] == b'\t' {
                if count < 8 { fields[count] = &b[start..i]; count += 1; }
                start = i + 1;
            }
        }
        match b[0] {
            b'R' => { self.count = 0; self.selected = 0; }
            b'S' if count >= 4 => {
                if self.count < MAX_SESSIONS {
                    let s = &mut self.sessions[self.count];
                    s.status = fields[1].first().copied().unwrap_or(b'i');
                    s.waiting = fields[2] == b"1";
                    if s.waiting { s.status = b'w'; }
                    s.title.set(fields[3]);
                    self.count += 1;
                }
            }
            b'D' if count >= 4 => {
                self.detail_title.set(fields[1]);
                self.detail_status = fields[2].first().copied().unwrap_or(b'i');
                self.body.set(fields[3]);
                self.rewrap();
                self.screen = Screen::Detail;
            }
            b'd' if count >= 2 => { self.body.append(fields[1]); self.rewrap_keep_scroll(); }
            b'P' | b'Q' => {
                self.decide_kind = b[0];
                self.prompt.set(if count >= 2 { fields[1] } else { b"" });
                self.option_count = 0;
                self.option_selected = 0;
                for f in fields.iter().skip(2) {
                    if !f.is_empty() && self.option_count < MAX_OPTS {
                        self.options[self.option_count].set(f);
                        self.option_count += 1;
                    }
                }
                self.screen = Screen::Decide;
                audio::speak(if b[0] == b'P' { "Birdsong needs your approval" } else { "Birdsong has a question" });
            }
            b'N' if count >= 2 => { self.notice.set(fields[1]); self.screen = Screen::Notice; }
            _ => {}
        }
        self.draw();
    }
    fn rewrap_keep_scroll(&mut self) {
        let at = self.scroll;
        self.rewrap();
        self.scroll = at;
    }
}

impl App for Birdsong {
    const NEW: Self = Birdsong {
        screen: Screen::List, sessions: [EMPTY_SESSION; MAX_SESSIONS], count: 0, selected: 0,
        detail_title: Buf::new(), detail_status: b'i', body: Buf::new(), wrapped: Buf::new(), scroll: 0,
        decide_kind: b'P', prompt: Buf::new(), options: [Buf::new(), Buf::new(), Buf::new(), Buf::new()],
        option_count: 0, option_selected: 0, notice: Buf::new(), pending: Buf::new(), has_pending: false,
    };
    fn start(&mut self) {
        input::claim_holds(true);
        time::set_foreground_interval(100);
        self.notice.set(b"Pair Birdsong on the phone,\nthen hold to refresh.");
        self.screen = Screen::Notice;
        self.draw();
    }
    fn tick(&mut self, _elapsed_ms: u32) {
        if self.has_pending && phone::send(core::str::from_utf8(self.pending.text()).unwrap_or("")) { self.has_pending = false; }
        if shell::context_changed() { self.draw(); }
    }
    fn message(&mut self, message: &str) { self.handle(message); }
    fn event(&mut self, event: Event) {
        match (self.screen, event) {
            (Screen::List, Event::SwipeForward) => { if self.selected > 0 { self.selected -= 1; } self.draw(); }
            (Screen::List, Event::SwipeBackward) => { if self.selected + 1 < self.count { self.selected += 1; } self.draw(); }
            (Screen::List, Event::Tap) => { if self.count > 0 { self.queue_index(b"open\t", self.selected); } }
            (Screen::List, Event::LongPress) => self.queue(b"refresh"),
            (Screen::Detail, Event::SwipeForward) => { self.scroll = self.scroll.saturating_sub(6); self.draw(); }
            (Screen::Detail, Event::SwipeBackward) => { if self.scroll + 6 < self.line_count() { self.scroll += 6; } self.draw(); }
            (Screen::Detail, Event::Tap) => {
                if self.detail_status == b'w' { self.queue(b"decide"); }
                else { self.screen = Screen::List; self.draw(); }
            }
            (Screen::Detail, Event::LongPress) => self.queue(b"dictate"),
            (Screen::Decide, Event::SwipeForward) => { if self.option_selected > 0 { self.option_selected -= 1; } self.draw(); }
            (Screen::Decide, Event::SwipeBackward) => { if self.option_selected + 1 < self.option_count { self.option_selected += 1; } self.draw(); }
            (Screen::Decide, Event::Tap) => { if self.option_count > 0 { self.queue_index(b"answer\t", self.option_selected); } }
            (Screen::Decide, Event::LongPress) => { self.screen = Screen::Detail; self.draw(); }
            (Screen::Notice, Event::Tap) => { self.screen = Screen::List; self.queue(b"refresh"); self.draw(); }
            _ => {}
        }
    }
}

miralib::app!(Birdsong, phone(1024, 512));
