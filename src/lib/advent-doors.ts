// 노엘 26 어드벤트 목업 공용 데이터 (확정 아님, 사진은 비공개 drafts 버킷)
export type Door = {
  day: number;
  shop: string;
  area: string;
  cake: string;
  price?: string;
  state: "open" | "soldout" | "soon";
  note: string;
  photo: string;
};

export const DOORS: Door[] = [
  { day: 7, shop: "파티스리 데시데", area: "서울 안국", cake: "크리스마스 백설", price: "75,000원", state: "open", note: "눈밭 위 눈사람, 4–6인", photo: "patisserie_decide/18107323490320208.jpg" },
  { day: 8, shop: "재인", area: "서울 한남", cake: "눈송이 왈츠 컬렉션", state: "soon", note: "오늘 11시 캐치테이블 예약 오픈", photo: "patisserie.jaein/18123811882953482.jpg" },
  { day: 9, shop: "아꽁뜨", area: "서울 연남", cake: "몽쉐리", price: "77,000원", state: "open", note: "자스민 밀크티 크림 · 라즈베리", photo: "acont_seoul/18021994712958171.jpg" },
  { day: 10, shop: "르슈망", area: "서울 용산", cake: "라네쥬", price: "74,000원", state: "open", note: "사계절 남산 시리즈, 겨울", photo: "le.chemin_seoul/18132094120867903.jpg" },
  { day: 11, shop: "빵에갸또", area: "경기 남양주", cake: "뷔슈 로쉐", price: "62,000원", state: "open", note: "쇼콜라 카라멜, 아몬드 로쉐", photo: "painsetgateaux/18020804981957655.jpg" },
  { day: 12, shop: "수르기", area: "서울 양재", cake: "마롱트리노엘", price: "220,000원", state: "open", note: "산타클로스 · 호두까기인형과 함께", photo: "souslegui/18133982437697187.jpg" },
  { day: 13, shop: "큐케이", area: "대구", cake: "땡큐 베리 모찌", price: "46,000원", state: "open", note: "츠지 출신 오너 파티시에", photo: "qk___official/18125212450972178.jpg" },
  { day: 14, shop: "르 페셰 미뇽", area: "서울 녹사평", cake: "플레어 드 노엘", price: "83,000원", state: "open", note: "타히티 바닐라 · 오렌지 블라썸", photo: "le.peche.mignon_/18181673722383746.jpg" },
  { day: 15, shop: "라바즈", area: "서울 망원", cake: "셰프의 겨울 디저트", state: "open", note: "전국 농장의 제철 과일", photo: "la_base_official/18128944948932157.jpg" },
  { day: 16, shop: "레아 파티스리", area: "부산 광안리", cake: "스노우 루돌프", price: "68,000원", state: "open", note: "산타모자와 함께", photo: "lea_patisserie_official/18087191978723131.jpg" },
  { day: 17, shop: "파티세리 송버드", area: "서울 매봉", cake: "트러플 초콜릿 케이크", state: "open", note: "디저트와 술의 페어링", photo: "patisserie.songbird/18289962649288559.jpg" },
  { day: 18, shop: "페블스", area: "서울 문래", cake: "딸기쇼트케이크", state: "soldout", note: "마감 · 갸또살롱 몫 3자리", photo: "pebbles_seoul/18139113109672010.jpg" },
  { day: 19, shop: "레브슈크레", area: "대구", cake: "부쉬 드 노엘 유자", price: "63,000원", state: "open", note: "유자 · 크림치즈", photo: "revesucre.korea/17920981854538992.jpg" },
  { day: 20, shop: "꼼따블르", area: "서울 혜화", cake: "멜팅스노우맨", price: "59,000원", state: "soldout", note: "마감 · 갸또살롱 몫 3자리", photo: "comf.table/17999136152840655.jpg" },
  { day: 21, shop: "파티세리 소신", area: "대전", cake: "소신트리", state: "open", note: "에콜 르노트르 출신", photo: "patisserie_sosin/18136262917749761.jpg" },
  { day: 22, shop: "알레", area: "부산 민락", cake: "딸기 엘더플라워 타르트", price: "74,000원", state: "open", note: "알렉시스 셰프", photo: "ale.busan/18117777695169217.jpg" },
  { day: 23, shop: "메종엠오", area: "서울 방배", cake: "브쉬 드 노엘 2026", state: "soldout", note: "올해 마감 · 내년 알림 받기", photo: "maison_m.o/18027091682926952.jpg" },
];

