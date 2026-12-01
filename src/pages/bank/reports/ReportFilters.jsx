/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 실제 분석 조회에서 사용할 수 있는 업종, 플랫폼, 입점사를 검색하고 선택합니다.
 */
import { useRef, useState } from "react";
import { dimensionLabel, trainingPeriod, useAnalytics } from "./ReportUI.jsx";

const fieldNames = { industry: "업종", platform_id: "플랫폼", merchant_id: "입점사" };
export function entityName(row, key) {
  return (
    (key.endsWith("_id") ? row[key.replace("_id", "_name")] : undefined) ??
    dimensionLabel(key, row[key])
  );
}

export function SearchSelect({
  label,
  value,
  options,
  onChange,
  query,
  disabled = false,
  placeholder = "전체",
}) {
  const details = useRef(null);
  const searchField = useRef(null);
  const [search, setSearch] = useState("");
  const matches = options.filter(([id, name]) =>
    `${name} ${id}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selected = options.find(([id]) => id === value);
  if (disabled)
    return (
      <label className="analytics-field">
        <span>{label}</span>
        <input disabled value="플랫폼 먼저 선택" readOnly />
      </label>
    );
  return (
    <div className="analytics-field analytics-picker">
      <span>{label}</span>
      <details
        ref={details}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}
        onToggle={(event) => {
          if (event.currentTarget.open) {
            setSearch("");
            searchField.current?.focus();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            details.current.open = false;
            details.current.querySelector("summary")?.focus();
          }
        }}
      >
        <summary aria-label={`${label} · ${selected?.[1] ?? (value || placeholder)}`}>
          <span>{selected?.[1] ?? (value || placeholder)}</span>
          <i aria-hidden="true" />
        </summary>
        <div className="analytics-picker-menu" role="group" aria-label={label + " 선택"}>
          <input
            ref={searchField}
            type="search"
            value={search}
            aria-label={label + " 검색"}
            placeholder={label + " 검색"}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
          />
          {!search && (
            <button
              type="button"
              aria-pressed={!value}
              onClick={() => {
                onChange("");
                details.current.open = false;
              }}
            >
              {placeholder}
            </button>
          )}
          {query?.status === "loading" && <small>선택 목록 조회 중</small>}
          {query?.status === "error" && (
            <button type="button" onClick={query.retry}>
              선택 목록 다시 조회
            </button>
          )}
          {query?.status !== "loading" && !matches.length && <small>선택할 항목이 없습니다.</small>}
          {matches.map(([id, name]) => (
            <button
              type="button"
              key={id}
              aria-pressed={id === value}
              onClick={() => {
                onChange(id);
                details.current.open = false;
              }}
            >
              {name}
              {id !== name && <small>{id}</small>}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}

export function EntityFields({
  draft,
  applied,
  update,
  industry = false,
  merchant = false,
  requirePlatform = false,
}) {
  const period = {
    start_date:
      applied.start_date < trainingPeriod.start_date
        ? applied.start_date
        : trainingPeriod.start_date,
    end_date:
      applied.end_date > trainingPeriod.end_date ? applied.end_date : trainingPeriod.end_date,
  };
  const industries = useAnalytics(industry ? "/industries" : null, period);
  const platforms = useAnalytics("/platforms", {
    ...period,
    industry: industry ? draft.industry : "",
  });
  const merchants = useAnalytics(
    merchant && (!requirePlatform || draft.platform_id) ? "/merchants" : null,
    { ...period, platform_id: draft.platform_id, industry: industry ? draft.industry : "" },
  );
  const field = (key, query, disabled) => {
    const rows = query.data?.items ?? [];
    const options = [...new Map(rows.map((row) => [row[key], entityName(row, key)])).entries()];
    return (
      <SearchSelect
        label={fieldNames[key]}
        value={draft[key]}
        options={options}
        query={query}
        disabled={disabled}
        onChange={(value) => update(key, value)}
      />
    );
  };
  return (
    <>
      {industry && field("industry", industries)}
      {field("platform_id", platforms)}
      {merchant && field("merchant_id", merchants, requirePlatform && !draft.platform_id)}
    </>
  );
}
