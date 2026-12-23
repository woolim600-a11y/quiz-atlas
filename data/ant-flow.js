/* NO.24 개미 픽셀 플로우 데이터 */
window.PG_ANT_FLOW = {
  id: "ant-flow",
  no: "NO.24",
  title: "개미 픽셀 플로우",
  category: "퍼즐·게임",
  bestKey: "pg_ant_flow_best",
  saveKey: "pg_ant_flow_save",
  soundKey: "pg_ant_flow_sound",
  slots: 5,
  colors: {
    tomato: { ko: "토마토", hex: "#e2574c" },
    pink: { ko: "분홍", hex: "#ec6f9e" },
    violet: { ko: "보라", hex: "#9b6fd3" },
    indigo: { ko: "남보라", hex: "#5d6fc2" },
    orange: { ko: "주황", hex: "#ef8f45" },
    lemon: { ko: "레몬", hex: "#e2bd3a" },
    lime: { ko: "연두", hex: "#9bc75a" },
    leaf: { ko: "잎새", hex: "#4fa36b" },
    sky: { ko: "하늘", hex: "#4e9bd6" },
    mint: { ko: "민트", hex: "#43b9a2" },
    teal: { ko: "청록", hex: "#2f8f9d" },
    brown: { ko: "초코", hex: "#a3704f" },
    cream: { ko: "크림", hex: "#d9bd85" },
    ice: { ko: "얼음", hex: "#8fc7e8" }
  },
  palettes: [
    ["tomato", "pink", "violet", "indigo"],
    ["orange", "lemon", "lime", "leaf"],
    ["sky", "mint", "teal", "indigo"],
    ["leaf", "lime", "lemon", "brown"],
    ["pink", "violet", "sky", "mint"],
    ["violet", "pink", "orange", "lemon"],
    ["mint", "leaf", "brown", "cream"],
    ["indigo", "violet", "sky", "ice"],
    ["orange", "tomato", "pink", "violet"],
    ["teal", "sky", "mint", "lemon"]
  ],
  shapes: ["circle", "diamond", "square", "heart", "star", "oval", "plus", "hex", "blob", "moon", "apple"],
  boosters: { undo: 2, vacuum: 1 },
  i18nSummary: {
    ko: { title: "개미 픽셀 플로우", subtitle: "바깥 테두리부터 같은 색 개미가 픽셀을 나르는 무한 스테이지 퍼즐" }
  }
};
