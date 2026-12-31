Fonts for diagrams drawn for the phones, both under the SIL Open Font License 1.1 (see the `-LICENSE.txt` files):

- **Sora**, regular (400) and bold (700) cut from the variable font at <https://github.com/google/fonts/tree/main/ofl/sora>, because the converter can't pick a weight from a variable font.
- **Noto Emoji**, regular (400) cut the same way from <https://github.com/google/fonts/tree/main/ofl/notoemoji>.

The cuts: `fonttools varLib.instancer 'Sora[wght].ttf' wght=400 --update-name-table -o Sora-Regular.ttf`.

`soraWidths.json` is Sora's letter widths for Mermaid: `npx mermaid font-table 'Sora[wght].ttf' --weight 400,700 --family Sora -o soraWidths.json`.
