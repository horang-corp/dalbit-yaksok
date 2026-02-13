import { assertAlmostEquals, assertEquals } from "@std/assert";
import { YaksokSession } from "../core/mod.ts";
import { DataScienceExtension } from "../data-science/mod.ts";

async function runData(code: string): Promise<string> {
  let output = "";
  let errorOutput = "";
  const session = new YaksokSession({
    stdout(value) {
      output += value + "\n";
    },
    stderr(value) {
      errorOutput += value + "\n";
    },
  });
  await session.extend(new DataScienceExtension());
  session.addModule("main", code);
  await session.runModule("main");

  if (errorOutput.trim()) {
    throw new Error(errorOutput.trim());
  }

  return output.trim();
}

Deno.test("결측치 처리", async () => {
  const out = await runData(`(@데이터 [1, "", "NaN", 2, 3]의 결측치 처리) 보여주기`);
  assertEquals(out, "[1, 2, 3]");
});

Deno.test("중복값 제거", async () => {
  const out = await runData(`(@데이터 [1, 1, 2, 2, 3, 1]의 중복값 제거) 보여주기`);
  assertEquals(out, "[1, 2, 3]");
});

Deno.test("이상치 탐지", async () => {
  const out = await runData(`(@데이터 [10, 11, 12, 12, 13, 100]의 이상치 탐지) 보여주기`);
  assertEquals(out, "[100]");
});

Deno.test("사분위수/IQR/경계", async () => {
  const out = await runData(`
데이터 = [1, 2, 3, 4, 5, 6, 7, 100]
(@데이터 (데이터)의 Q1) 보여주기
(@데이터 (데이터)의 Q2) 보여주기
(@데이터 (데이터)의 Q3) 보여주기
(@데이터 (데이터)의 Q4) 보여주기
(@데이터 (데이터)의 IQR) 보여주기
(@데이터 (데이터)의 IQR 최솟값) 보여주기
(@데이터 (데이터)의 IQR 최댓값) 보여주기
`);
  const [q1, q2, q3, q4, iqr, low, high] = out.split("\n").map((x) => parseFloat(x));
  assertEquals(q1, 2.5);
  assertEquals(q2, 4.5);
  assertEquals(q3, 6.5);
  assertEquals(q4, 100);
  assertEquals(iqr, 4);
  assertEquals(low, -3.5);
  assertEquals(high, 12.5);
});

Deno.test("정규화", async () => {
  const out = await runData(`(@데이터 [10, 20, 30]의 정규화) 보여주기`);
  assertEquals(out, "[0, 0.5, 1]");
});

Deno.test("표준화", async () => {
  const out = await runData(`(@데이터 [1, 2, 3]의 표준화) 보여주기`);
  const vals = out.slice(1, -1).split(",").map((x) => parseFloat(x.trim()));
  assertAlmostEquals(vals[0], -1.22474487139, 1e-6);
  assertAlmostEquals(vals[1], 0, 1e-6);
  assertAlmostEquals(vals[2], 1.22474487139, 1e-6);
});

Deno.test("혼동행렬", async () => {
  const out = await runData(`(@데이터 [1, 1, 0, 0]와 [1, 0, 1, 0]의 혼동행렬) 보여주기`);
  assertEquals(out, "[[1, 1], [1, 1]]");
});

Deno.test("정밀도/재현율/F1", async () => {
  const out = await runData(`
예측 = [1, 1, 0, 0]
실제 = [1, 0, 1, 0]
(@데이터 (예측)와 (실제)의 정밀도) 보여주기
(@데이터 (예측)와 (실제)의 재현율) 보여주기
(@데이터 (예측)와 (실제)의 F1스코어) 보여주기
`);
  const [p, r, f1] = out.split("\n").map((x) => parseFloat(x));
  assertAlmostEquals(p, 0.5, 1e-10);
  assertAlmostEquals(r, 0.5, 1e-10);
  assertAlmostEquals(f1, 0.5, 1e-10);
});

Deno.test("평균제곱오차", async () => {
  const out = await runData(`(@데이터 [3, -0.5, 2, 7]와 [2.5, 0.0, 2, 8]의 평균제곱오차) 보여주기`);
  assertAlmostEquals(parseFloat(out), 0.375, 1e-12);
});

Deno.test("코사인유사도", async () => {
  const out = await runData(`(@데이터 [1, 0, 1]와 [1, 1, 0]의 코사인유사도) 보여주기`);
  assertAlmostEquals(parseFloat(out), 0.5, 1e-12);
});

Deno.test("유클리드거리", async () => {
  const out = await runData(`(@데이터 [0, 0]와 [3, 4]의 유클리드거리) 보여주기`);
  assertEquals(out, "5");
});

Deno.test("자카드유사도", async () => {
  const out = await runData(`(@데이터 [["A", "B", "C"], ["B", "C", "D"]]의 자카드유사도) 보여주기`);
  assertAlmostEquals(parseFloat(out), 0.5, 1e-12);
});

Deno.test("지지도", async () => {
  const out = await runData(`(@데이터 [1, 0, 1, 1, 0]의 지지도) 보여주기`);
  assertAlmostEquals(parseFloat(out), 0.6, 1e-12);
});

Deno.test("신뢰도", async () => {
  const out = await runData(`(@데이터 [1, 1, 0, 1]와 [1, 0, 1, 1]의 신뢰도) 보여주기`);
  assertAlmostEquals(parseFloat(out), 2 / 3, 1e-12);
});

Deno.test("향상도", async () => {
  const out = await runData(`(@데이터 [1, 1, 0, 1]와 [1, 0, 1, 1]의 향상도) 보여주기`);
  assertAlmostEquals(parseFloat(out), 8 / 9, 1e-12);
});
