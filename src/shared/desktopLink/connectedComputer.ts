/** Another computer this one was connected to, as menus and dialogs list it. Its token never leaves main. */
export interface ConnectedComputer {
  id: string;
  name: string;
  /** Host and port, to tell two ways to reach one computer apart. */
  address: string;
}
