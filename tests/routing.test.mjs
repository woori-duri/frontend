/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 기존 링크 호환과 은행 경로 판별 및 일반 URL 이동의 회귀를 검증합니다.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { legacyHashPath, navigateTo, LOCATION_CHANGE_EVENT } from "../src/utils/navigation.js";
import { bankConsoleMenus } from "../src/constants/bankNavigation.js";
import {
  isBankRoute,
  isBankPageRoute,
  bankPageFromLocation,
} from "../src/utils/bankPermissions.js";

test("은행 기본·기업 로그인·공개 체험 경로를 구분한다", () => {
  for (const [pathname, bank] of [
    ["/", true],
    ["/bank", true],
    ["/bank/login", true],
    ["/login", false],
    ["/trial", false],
  ]) {
    assert.equal(isBankRoute({ pathname }), bank, pathname);
  }
  assert.equal(isBankPageRoute({ pathname: "/bank/login" }), false);
});

test("은행 전체 메뉴와 이전 링크가 같은 업무 화면으로 연결된다", () => {
  for (const [page] of bankConsoleMenus) {
    const pathname = `/bank/${page}`;
    assert.equal(isBankRoute({ pathname }), true);
    assert.equal(isBankPageRoute({ pathname }), true);
    assert.equal(bankPageFromLocation({ pathname }), page);
    assert.equal(legacyHashPath({ hash: `#${page}` }), pathname);
    assert.equal(bankPageFromLocation({ pathname: `/${page}` }), page);
  }
  for (const alias of ["approval", "approvals"])
    assert.equal(bankPageFromLocation({ pathname: `/bank/${alias}` }), "review");
  assert.equal(bankPageFromLocation({ pathname: "/bank/platform-contract" }), "platform");
});

test("기존 로그인·체험 링크와 검색 조건을 보존한다", () => {
  for (const path of ["login", "trial", "bank", "bank/login"])
    assert.equal(legacyHashPath({ hash: `#/${path}` }), `/${path}`);
  assert.equal(legacyHashPath({ hash: "#/", search: "?from=test" }), "/?from=test");
  assert.equal(
    legacyHashPath({ hash: "#industry?filter=approved", search: "?from=old" }),
    "/bank/industry?from=old&filter=approved",
  );
  assert.equal(legacyHashPath({ hash: "#unknown" }), null);
});

test("화면 이동은 push·replace와 변경 알림을 구분하고 외부·해시 이동을 거절한다", () => {
  const events = new EventTarget();
  const calls = [];
  globalThis.window = events;
  window.location = new URL("https://example.test/");
  window.history = Object.fromEntries(
    ["pushState", "replaceState"].map((method) => [
      method,
      (_state, _title, path) => {
        calls.push([method, path]);
        window.location = new URL(path, window.location);
      },
    ]),
  );
  let updates = 0;
  events.addEventListener(LOCATION_CHANGE_EVENT, () => updates++);
  navigateTo("/bank/industry");
  navigateTo("/bank/industry");
  navigateTo("/bank/login", { replace: true });
  assert.deepEqual(calls, [
    ["pushState", "/bank/industry"],
    ["replaceState", "/bank/login"],
  ]);
  assert.equal(updates, 2);
  assert.throws(() => navigateTo("https://external.test/"));
  assert.throws(() => navigateTo("/#industry"));
  delete globalThis.window;
});
