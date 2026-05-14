export type PanelToBgMessage =
  | { type: "INIT"; tabId: number }
  | { type: "START_PICK"; tabId: number };

export type ContentToBgMessage =
  | { type: "ELEMENT_SELECTED"; payload: any };

export type BgToPanelMessage =
  | { type: "ELEMENT_SELECTED"; payload: any };
