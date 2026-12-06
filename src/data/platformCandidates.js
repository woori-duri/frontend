/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: safe-react의 8개 플랫폼 연동 후보와 입점사·모의 계좌·거래 통계를 제공합니다.
 */
export const platformCandidates = [
  {
    platform_code: "PL-001",
    platform_name: "메디온 유통",
    industry_id: 1,
    stats: {
      total: 10000,
      refund: 340,
      amount: 100000000,
      refund_amount: 4000000,
    },
    account: "MOCK-P-1",
    merchants: [
      {
        external_merchant_id: "EXT-1",
        merchant_code: "M-1-1",
        merchant_name: "메디온 유통 제휴사 1",
        account: "MOCK-M-1-1",
      },
      {
        external_merchant_id: "EXT-2",
        merchant_code: "M-1-2",
        merchant_name: "메디온 유통 제휴사 2",
        account: "MOCK-M-1-2",
      },
      {
        external_merchant_id: "EXT-3",
        merchant_code: "M-1-3",
        merchant_name: "메디온 유통 제휴사 3",
        account: "MOCK-M-1-3",
      },
    ],
  },
  {
    platform_code: "PL-002",
    platform_name: "팜브릿지",
    industry_id: 1,
    stats: {
      total: 10000,
      refund: 440,
      amount: 100000000,
      refund_amount: 4100000,
    },
    account: "MOCK-P-2",
    merchants: [
      {
        external_merchant_id: "EXT-1",
        merchant_code: "M-2-1",
        merchant_name: "팜브릿지 제휴사 1",
        account: "MOCK-M-2-1",
      },
      {
        external_merchant_id: "EXT-2",
        merchant_code: "M-2-2",
        merchant_name: "팜브릿지 제휴사 2",
        account: "MOCK-M-2-2",
      },
      {
        external_merchant_id: "EXT-3",
        merchant_code: "M-2-3",
        merchant_name: "팜브릿지 제휴사 3",
        account: "MOCK-M-2-3",
      },
    ],
  },
  {
    platform_code: "PL-003",
    platform_name: "에어링크",
    industry_id: 2,
    stats: {
      total: 10000,
      refund: 1240,
      amount: 100000000,
      refund_amount: 14500000,
    },
    account: "MOCK-P-3",
    merchants: [
      {
        external_merchant_id: "EXT-1",
        merchant_code: "M-3-1",
        merchant_name: "에어링크 제휴사 1",
        account: "MOCK-M-3-1",
      },
      {
        external_merchant_id: "EXT-2",
        merchant_code: "M-3-2",
        merchant_name: "에어링크 제휴사 2",
        account: "MOCK-M-3-2",
      },
      {
        external_merchant_id: "EXT-3",
        merchant_code: "M-3-3",
        merchant_name: "에어링크 제휴사 3",
        account: "MOCK-M-3-3",
      },
    ],
  },
  {
    platform_code: "PL-004",
    platform_name: "스카이파트너스",
    industry_id: 2,
    stats: {
      total: 10000,
      refund: 640,
      amount: 100000000,
      refund_amount: 4300000,
    },
    account: "MOCK-P-4",
    merchants: [
      {
        external_merchant_id: "EXT-1",
        merchant_code: "M-4-1",
        merchant_name: "스카이파트너스 제휴사 1",
        account: "MOCK-M-4-1",
      },
      {
        external_merchant_id: "EXT-2",
        merchant_code: "M-4-2",
        merchant_name: "스카이파트너스 제휴사 2",
        account: "MOCK-M-4-2",
      },
      {
        external_merchant_id: "EXT-3",
        merchant_code: "M-4-3",
        merchant_name: "스카이파트너스 제휴사 3",
        account: "MOCK-M-4-3",
      },
    ],
  },
  {
    platform_code: "PL-005",
    platform_name: "우리호텔",
    industry_id: 3,
    stats: {
      total: 10000,
      refund: 740,
      amount: 100000000,
      refund_amount: 4400000,
    },
    account: "MOCK-P-5",
    merchants: [
      {
        external_merchant_id: "EXT-1",
        merchant_code: "M-5-1",
        merchant_name: "우리호텔 제휴사 1",
        account: "MOCK-M-5-1",
      },
      {
        external_merchant_id: "EXT-2",
        merchant_code: "M-5-2",
        merchant_name: "우리호텔 제휴사 2",
        account: "MOCK-M-5-2",
      },
      {
        external_merchant_id: "EXT-3",
        merchant_code: "M-5-3",
        merchant_name: "우리호텔 제휴사 3",
        account: "MOCK-M-5-3",
      },
    ],
  },
  {
    platform_code: "PL-006",
    platform_name: "우리트래블",
    industry_id: 4,
    stats: {
      total: 10000,
      refund: 840,
      amount: 100000000,
      refund_amount: 4500000,
    },
    account: "MOCK-P-6",
    merchants: [
      {
        external_merchant_id: "EXT-1",
        merchant_code: "M-6-1",
        merchant_name: "우리트래블 제휴사 1",
        account: "MOCK-M-6-1",
      },
      {
        external_merchant_id: "EXT-2",
        merchant_code: "M-6-2",
        merchant_name: "우리트래블 제휴사 2",
        account: "MOCK-M-6-2",
      },
      {
        external_merchant_id: "EXT-3",
        merchant_code: "M-6-3",
        merchant_name: "우리트래블 제휴사 3",
        account: "MOCK-M-6-3",
      },
    ],
  },
  {
    platform_code: "PL-007",
    platform_name: "우리배달",
    industry_id: 5,
    stats: {
      total: 10000,
      refund: 940,
      amount: 100000000,
      refund_amount: 4600000,
    },
    account: "MOCK-P-7",
    merchants: [
      {
        external_merchant_id: "EXT-1",
        merchant_code: "M-7-1",
        merchant_name: "우리배달 제휴사 1",
        account: "MOCK-M-7-1",
      },
      {
        external_merchant_id: "EXT-2",
        merchant_code: "M-7-2",
        merchant_name: "우리배달 제휴사 2",
        account: "MOCK-M-7-2",
      },
      {
        external_merchant_id: "EXT-3",
        merchant_code: "M-7-3",
        merchant_name: "우리배달 제휴사 3",
        account: "MOCK-M-7-3",
      },
    ],
  },
  {
    platform_code: "PL-008",
    platform_name: "우리티켓",
    industry_id: 6,
    stats: {
      total: 10000,
      refund: 1040,
      amount: 100000000,
      refund_amount: 4700000,
    },
    account: "MOCK-P-8",
    merchants: [
      {
        external_merchant_id: "EXT-1",
        merchant_code: "M-8-1",
        merchant_name: "우리티켓 제휴사 1",
        account: "MOCK-M-8-1",
      },
      {
        external_merchant_id: "EXT-2",
        merchant_code: "M-8-2",
        merchant_name: "우리티켓 제휴사 2",
        account: "MOCK-M-8-2",
      },
      {
        external_merchant_id: "EXT-3",
        merchant_code: "M-8-3",
        merchant_name: "우리티켓 제휴사 3",
        account: "MOCK-M-8-3",
      },
    ],
  },
];
