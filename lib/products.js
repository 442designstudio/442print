// 상품·옵션·가격표. 가격은 모두 "임시 가격"입니다. 실제 가격표가 생기면 이 파일만 고치면 됩니다.
// 가격 계산식: (기본단가 + 선택한 옵션 추가금) x 수량 단가율 x 수량 + 초기비용 → 부가세 10% 별도
export const products = [
  {
    slug: 'namecard', name: '명함', unit: '장', tagline: '100장부터, 당일 시안 확인',
    base: 30, setup: 3000,
    qtys: [{ v: 100, rate: 1.5 }, { v: 200, rate: 1.2 }, { v: 500, rate: 1 }, { v: 1000, rate: 0.8 }],
    groups: [
      { key: 'paper', label: '용지', choices: [{ v: 'n250', label: '일반지 250g', add: 0 }, { v: 'p300', label: '고급지 300g', add: 15 }, { v: 'imp', label: '수입지', add: 40 }] },
      { key: 'side', label: '인쇄면', choices: [{ v: 's1', label: '단면', add: 0 }, { v: 's2', label: '양면', add: 10 }] },
      { key: 'coat', label: '코팅', choices: [{ v: 'c0', label: '없음', add: 0 }, { v: 'cm', label: '무광', add: 8 }, { v: 'cg', label: '유광', add: 8 }] },
    ],
  },
  {
    slug: 'flyer', name: '전단', unit: '장', tagline: '행사·홍보용 낱장 인쇄',
    base: 40, setup: 15000,
    qtys: [{ v: 500, rate: 1.3 }, { v: 1000, rate: 1 }, { v: 2000, rate: 0.8 }, { v: 5000, rate: 0.6 }],
    groups: [
      { key: 'size', label: '크기', choices: [{ v: 'a5', label: 'A5', add: 0 }, { v: 'b5', label: 'B5', add: 15 }, { v: 'a4', label: 'A4', add: 30 }] },
      { key: 'paper', label: '용지', choices: [{ v: 'a90', label: '아트지 90g', add: 0 }, { v: 'a120', label: '아트지 120g', add: 10 }, { v: 's150', label: '스노우 150g', add: 20 }] },
      { key: 'side', label: '인쇄면', choices: [{ v: 's1', label: '단면', add: 0 }, { v: 's2', label: '양면', add: 15 }] },
    ],
  },
  {
    slug: 'sticker', name: '스티커', unit: '장', tagline: '모양대로 자르는 맞춤 스티커',
    base: 60, setup: 5000,
    qtys: [{ v: 100, rate: 1.5 }, { v: 300, rate: 1.2 }, { v: 500, rate: 1 }, { v: 1000, rate: 0.8 }],
    groups: [
      { key: 'shape', label: '모양', choices: [{ v: 'sq', label: '사각', add: 0 }, { v: 'ci', label: '원형', add: 10 }, { v: 'free', label: '자유 모양(도무송)', add: 40 }] },
      { key: 'size', label: '크기', choices: [{ v: '50', label: '50×50mm', add: 0 }, { v: '70', label: '70×70mm', add: 30 }, { v: '100', label: '100×100mm', add: 80 }] },
      { key: 'mat', label: '재질', choices: [{ v: 'art', label: '아트지', add: 0 }, { v: 'yupo', label: '방수(유포지)', add: 30 }, { v: 'kraft', label: '크라프트', add: 25 }] },
    ],
  },
  {
    slug: 'booklet', name: '책자', unit: '권', tagline: '10권부터 소량 제작',
    base: 1500, setup: 20000,
    qtys: [{ v: 10, rate: 1.6 }, { v: 30, rate: 1.3 }, { v: 50, rate: 1 }, { v: 100, rate: 0.85 }, { v: 300, rate: 0.7 }],
    groups: [
      { key: 'bind', label: '제본', choices: [{ v: 'saddle', label: '중철(가운데 철심)', add: 0 }, { v: 'perfect', label: '무선(풀 제본)', add: 800 }, { v: 'hard', label: '양장(단단한 표지)', add: 4000 }] },
      { key: 'size', label: '크기', choices: [{ v: 'a5', label: 'A5', add: 0 }, { v: 'b5', label: 'B5', add: 500 }, { v: 'a4', label: 'A4', add: 1000 }] },
      { key: 'pages', label: '쪽수', choices: [{ v: '16', label: '16쪽', add: 0 }, { v: '32', label: '32쪽', add: 1000 }, { v: '64', label: '64쪽', add: 2500 }, { v: '100', label: '100쪽', add: 4500 }] },
      { key: 'paper', label: '본문 종이', choices: [{ v: 'mojo', label: '모조지', add: 0 }, { v: 'snow', label: '스노우(사진 선명)', add: 800 }] },
    ],
  },
  {
    slug: 'package', name: '패키지', unit: '개', tagline: '제품 박스·슬리브 맞춤 제작',
    base: 400, setup: 80000,
    qtys: [{ v: 500, rate: 1.3 }, { v: 1000, rate: 1 }, { v: 3000, rate: 0.8 }],
    groups: [
      { key: 'type', label: '박스 모양', choices: [{ v: 'lid', label: '맞뚜껑', add: 0 }, { v: 'cross', label: '십자 조립', add: 30 }, { v: 'glue', label: '삼면 접착', add: 50 }, { v: 'top', label: '상하짝(고급)', add: 600 }, { v: 'sleeve', label: '슬리브(덧씌움)', add: -100 }] },
      { key: 'size', label: '크기', choices: [{ v: 's', label: '소(한 변 10cm 이하)', add: 0 }, { v: 'm', label: '중', add: 200 }, { v: 'l', label: '대', add: 500 }] },
      { key: 'paper', label: '종이', choices: [{ v: 'ivory', label: '아이보리 300g', add: 0 }, { v: 'snow', label: '스노우 350g', add: 40 }, { v: 'kraft', label: '크라프트', add: 30 }] },
      { key: 'finish', label: '마감', choices: [{ v: 'none', label: '없음', add: 0 }, { v: 'matte', label: '무광 코팅', add: 60 }, { v: 'foil', label: '금박', add: 300 }] },
    ],
  },
];

export function calcPrice(p, sel, qty) {
  const add = p.groups.reduce((s, g) => s + (g.choices.find((c) => c.v === sel[g.key])?.add ?? 0), 0);
  const rate = p.qtys.find((q) => q.v === qty)?.rate ?? 1;
  const unit = Math.max(1, p.base + add) * rate;
  const supply = Math.round((unit * qty + p.setup) / 10) * 10;
  const vat = Math.round((supply * 0.1) / 10) * 10;
  return { unit: Math.round(unit * 10) / 10, supply, vat, total: supply + vat };
}
export const won = (n) => n.toLocaleString('ko-KR') + '원';
