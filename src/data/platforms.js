/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본의 등록 플랫폼 4개와 입점사·계좌·계약·상속 정책을 플랫폼 목록에 연결합니다.
 */
import { sourceDatabase } from "./sourceDatabase.js";
import { policyToRules, payoutLabel, merchantToView } from "../utils/importedData.js";

const initialPlatforms = sourceDatabase.platform.map((platform) => {
  const industry = sourceDatabase.industry.find(
    (item) => item.industry_id === platform.industry_id,
  );
  const applied = sourceDatabase.platform_template.find(
    (item) => item.platform_id === platform.platform_id,
  );
  const base = sourceDatabase.industry_template.find(
    (item) => item.template_id === applied.industry_template_id,
  );
  const account = sourceDatabase.settlement_account.find(
    (item) => item.account_id === platform.settlement_account_id,
  );
  const contracts = sourceDatabase.platform_merchant_contract.filter(
    (item) => item.platform_id === platform.platform_id,
  );
  const cycle = payoutLabel(applied.final_fields);
  const rate = applied.final_fields.fee_policy.rate;
  const merchantList = sourceDatabase.merchant
    .filter((item) => item.platform_id === platform.platform_id)
    .map((merchant) => ({
      ...merchantToView(
        merchant,
        sourceDatabase.settlement_account.find(
          (item) => item.account_id === merchant.settlement_account_id,
        ),
        cycle,
        rate,
      ),
      contracts: contracts.filter((item) => item.merchant_id === merchant.merchant_id),
    }));
  return {
    ...platform,
    id: `platform-${platform.platform_code}`,
    name: platform.platform_name,
    industry: industry.industry_name,
    templateId: `industry-template-${base.template_id}`,
    templateVersion: base.version,
    account: `${account.bank_name} ${account.account_number}`,
    cycle,
    rate,
    rules: policyToRules(applied.final_fields, industry, `platform-${platform.platform_code}`),
    merchantList,
    merchants: merchantList.length,
    status: platform.status === "ACTIVE" ? "활성" : "승인 대기",
    appliedTemplate: applied,
    settlementAccount: account,
    contracts,
  };
});

export { initialPlatforms };
