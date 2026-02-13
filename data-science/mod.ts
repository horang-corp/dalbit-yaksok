import {
  type Extension,
  type ExtensionManifest,
  type FunctionInvokingParams,
  ListValue,
  NumberValue,
  StringValue,
  type ValueType,
} from "@dalbit-yaksok/core";

export class DataScienceExtension implements Extension {
  public manifest: ExtensionManifest = {
    ffiRunner: {
      runtimeName: "데이터",
    },
    module: {
      데이터: `
번역(데이터), (리스트)의 결측치 처리
***
MISSING_VALUE_HANDLE
***

번역(데이터), (리스트)의 중복값 제거
***
DEDUP
***

번역(데이터), (리스트)의 이상치 탐지
***
OUTLIER_IQR
***

번역(데이터), (리스트)의 사분범위/IQR
***
IQR
***

번역(데이터), (리스트)의 1사분위수/Q1
***
Q1
***

번역(데이터), (리스트)의 2사분위수/Q2
***
Q2
***

번역(데이터), (리스트)의 3사분위수/Q3
***
Q3
***

번역(데이터), (리스트)의 4사분위수/Q4
***
Q4
***

번역(데이터), (리스트)의 IQR 최솟값/최솟값 경계
***
IQR_LOWER_BOUND
***

번역(데이터), (리스트)의 IQR 최댓값/최댓값 경계
***
IQR_UPPER_BOUND
***

번역(데이터), (리스트)의 정규화
***
MINMAX_NORMALIZE
***

번역(데이터), (리스트)의 표준화
***
ZSCORE_STANDARDIZE
***

번역(데이터), (예측)와/과 (실제)의 혼동 행렬/혼동행렬
***
CONFUSION_MATRIX
***

번역(데이터), (예측)와/과 (실제)의 정밀도
***
PRECISION
***

번역(데이터), (예측)와/과 (실제)의 재현율
***
RECALL
***

번역(데이터), (예측)와/과 (실제)의 F1-스코어/F1스코어
***
F1_SCORE
***

번역(데이터), (예측)와/과 (실제)의 평균제곱오차
***
MSE
***

번역(데이터), (리스트1)와/과 (리스트2)의 코사인유사도
***
COSINE_SIMILARITY
***

번역(데이터), (리스트1)와/과 (리스트2)의 유클리드거리
***
EUCLIDEAN_DISTANCE
***

번역(데이터), (항목_리스트)의 자카드유사도
***
JACCARD_SIMILARITY
***

번역(데이터), (항목_리스트)의 지지도
***
SUPPORT
***

번역(데이터), (항목A)와/과 (항목B)의 신뢰도
***
CONFIDENCE
***

번역(데이터), (항목A)와/과 (항목B)의 향상도
***
LIFT
***
`,
    },
  };

  executeFFI(
    code: string,
    args: FunctionInvokingParams,
  ): ValueType | Promise<ValueType> {
    const action = code.trim();

    switch (action) {
      case "MISSING_VALUE_HANDLE":
        return this.withAnyList(args, "리스트", (list) => this.dropMissing(list));
      case "DEDUP":
        return this.withAnyList(args, "리스트", (list) => this.deduplicate(list));
      case "OUTLIER_IQR":
        return this.withNumberList(args, "리스트", (nums) => this.detectOutliersIqr(nums));
      case "IQR":
        return this.withNumberList(args, "리스트", (nums) => {
          const { q1, q3 } = this.quartileStats(nums);
          return new NumberValue(q3 - q1);
        });
      case "Q1":
        return this.withNumberList(args, "리스트", (nums) => new NumberValue(this.quartileStats(nums).q1));
      case "Q2":
        return this.withNumberList(args, "리스트", (nums) => new NumberValue(this.quartileStats(nums).q2));
      case "Q3":
        return this.withNumberList(args, "리스트", (nums) => new NumberValue(this.quartileStats(nums).q3));
      case "Q4":
        return this.withNumberList(args, "리스트", (nums) => new NumberValue(this.quartileStats(nums).q4));
      case "IQR_LOWER_BOUND":
        return this.withNumberList(args, "리스트", (nums) => {
          const { q1, iqr } = this.quartileStats(nums);
          return new NumberValue(q1 - 1.5 * iqr);
        });
      case "IQR_UPPER_BOUND":
        return this.withNumberList(args, "리스트", (nums) => {
          const { q3, iqr } = this.quartileStats(nums);
          return new NumberValue(q3 + 1.5 * iqr);
        });
      case "MINMAX_NORMALIZE":
        return this.withNumberList(args, "리스트", (nums) => this.minMaxNormalize(nums));
      case "ZSCORE_STANDARDIZE":
        return this.withNumberList(args, "리스트", (nums) => this.zscore(nums));
      case "CONFUSION_MATRIX":
        return this.withTwoLists(args, "예측", "실제", (pred, actual) => {
          const { tp, fp, fn, tn } = this.confusionStats(pred, actual);
          return new ListValue([
            new ListValue([new NumberValue(tp), new NumberValue(fp)]),
            new ListValue([new NumberValue(fn), new NumberValue(tn)]),
          ]);
        });
      case "PRECISION":
        return this.withTwoLists(args, "예측", "실제", (pred, actual) => {
          const { tp, fp } = this.confusionStats(pred, actual);
          return new NumberValue(tp + fp === 0 ? 0 : tp / (tp + fp));
        });
      case "RECALL":
        return this.withTwoLists(args, "예측", "실제", (pred, actual) => {
          const { tp, fn } = this.confusionStats(pred, actual);
          return new NumberValue(tp + fn === 0 ? 0 : tp / (tp + fn));
        });
      case "F1_SCORE":
        return this.withTwoLists(args, "예측", "실제", (pred, actual) => {
          const { tp, fp, fn } = this.confusionStats(pred, actual);
          const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
          const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
          const denom = precision + recall;
          return new NumberValue(denom === 0 ? 0 : (2 * precision * recall) / denom);
        });
      case "MSE":
        return this.withTwoNumberLists(args, "예측", "실제", (pred, actual) => {
          this.assertSameLength(pred, actual);
          let sum = 0;
          for (let i = 0; i < pred.length; i++) {
            const d = pred[i] - actual[i];
            sum += d * d;
          }
          return new NumberValue(sum / pred.length);
        });
      case "COSINE_SIMILARITY":
        return this.withTwoNumberLists(args, "리스트1", "리스트2", (a, b) => {
          this.assertSameLength(a, b);
          let dot = 0;
          let magA = 0;
          let magB = 0;
          for (let i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            magA += a[i] * a[i];
            magB += b[i] * b[i];
          }
          const denom = Math.sqrt(magA) * Math.sqrt(magB);
          return new NumberValue(denom === 0 ? 0 : dot / denom);
        });
      case "EUCLIDEAN_DISTANCE":
        return this.withTwoNumberLists(args, "리스트1", "리스트2", (a, b) => {
          this.assertSameLength(a, b);
          let sum = 0;
          for (let i = 0; i < a.length; i++) {
            const d = a[i] - b[i];
            sum += d * d;
          }
          return new NumberValue(Math.sqrt(sum));
        });
      case "JACCARD_SIMILARITY":
        return this.withAnyList(args, "항목_리스트", (list) => {
          const entries = [...list.enumerate()].map((v) => this.stringKey(v));
          if (entries.length !== 2) {
            throw new Error("자카드유사도는 [집합1, 집합2] 형태가 필요합니다");
          }
          const a = this.toSet(entries[0]);
          const b = this.toSet(entries[1]);
          const intersection = [...a].filter((x) => b.has(x)).length;
          const union = new Set([...a, ...b]).size;
          return new NumberValue(union === 0 ? 0 : intersection / union);
        });
      case "SUPPORT":
        return this.withAnyList(args, "항목_리스트", (list) => {
          const values = [...list.enumerate()];
          if (values.length === 0) {
            throw new Error("목록이 비어있습니다");
          }
          const hit = values.filter((v) => this.toBinary(v) === 1).length;
          return new NumberValue(hit / values.length);
        });
      case "CONFIDENCE":
        return this.withTwoLists(args, "항목A", "항목B", (a, b) => {
          this.assertSameLength(a, b);
          let countA = 0;
          let countAB = 0;
          for (let i = 0; i < a.length; i++) {
            const av = this.toBinary(a[i]);
            const bv = this.toBinary(b[i]);
            if (av === 1) {
              countA += 1;
              if (bv === 1) countAB += 1;
            }
          }
          return new NumberValue(countA === 0 ? 0 : countAB / countA);
        });
      case "LIFT":
        return this.withTwoLists(args, "항목A", "항목B", (a, b) => {
          this.assertSameLength(a, b);
          let countA = 0;
          let countB = 0;
          let countAB = 0;
          for (let i = 0; i < a.length; i++) {
            const av = this.toBinary(a[i]);
            const bv = this.toBinary(b[i]);
            if (av === 1) countA += 1;
            if (bv === 1) countB += 1;
            if (av === 1 && bv === 1) countAB += 1;
          }
          const n = a.length;
          if (countA === 0 || countB === 0) return new NumberValue(0);
          const supportA = countA / n;
          const supportB = countB / n;
          const confidence = countAB / countA;
          return new NumberValue(confidence / supportB / supportA * supportA);
        });
      default:
        throw new Error(`알 수 없는 데이터 연산입니다: ${action}`);
    }
  }

  private assertListValue(value: ValueType): asserts value is ListValue {
    if (!(value instanceof ListValue)) {
      throw new Error("목록이 필요합니다");
    }
  }

  private assertNumber(value: ValueType): asserts value is NumberValue {
    if (!(value instanceof NumberValue)) {
      throw new Error("숫자가 필요합니다");
    }
  }

  private assertSameLength(a: unknown[], b: unknown[]) {
    if (a.length !== b.length) {
      throw new Error("두 목록의 길이가 같아야 합니다");
    }
  }

  private withAnyList(
    args: FunctionInvokingParams,
    key: string,
    callback: (list: ListValue) => ValueType,
  ): ValueType {
    const list = args[key];
    this.assertListValue(list);
    return callback(list);
  }

  private withNumberList(
    args: FunctionInvokingParams,
    key: string,
    callback: (nums: number[]) => ValueType,
  ): ValueType {
    const list = args[key];
    this.assertListValue(list);
    return callback(this.extractNumbers(list));
  }

  private withTwoLists(
    args: FunctionInvokingParams,
    keyA: string,
    keyB: string,
    callback: (a: ValueType[], b: ValueType[]) => ValueType,
  ): ValueType {
    const listA = args[keyA];
    const listB = args[keyB];
    this.assertListValue(listA);
    this.assertListValue(listB);
    const a = [...listA.enumerate()];
    const b = [...listB.enumerate()];
    return callback(a, b);
  }

  private withTwoNumberLists(
    args: FunctionInvokingParams,
    keyA: string,
    keyB: string,
    callback: (a: number[], b: number[]) => ValueType,
  ): ValueType {
    const listA = args[keyA];
    const listB = args[keyB];
    this.assertListValue(listA);
    this.assertListValue(listB);
    return callback(this.extractNumbers(listA), this.extractNumbers(listB));
  }

  private extractNumbers(list: ListValue): number[] {
    const out: number[] = [];
    for (const item of list.enumerate()) {
      this.assertNumber(item);
      out.push(item.value);
    }
    if (out.length === 0) {
      throw new Error("목록이 비어있습니다");
    }
    return out;
  }

  private dropMissing(list: ListValue): ListValue {
    const filtered = [...list.enumerate()].filter((item) => {
      if (item instanceof NumberValue) {
        return !Number.isNaN(item.value);
      }
      if (item instanceof StringValue) {
        const t = item.value.trim().toLowerCase();
        return t !== "" && t !== "nan" && t !== "null" && t !== "none";
      }
      return true;
    });
    return new ListValue(filtered);
  }

  private deduplicate(list: ListValue): ListValue {
    const seen = new Set<string>();
    const out: ValueType[] = [];
    for (const item of list.enumerate()) {
      const key = item.toPrint();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return new ListValue(out);
  }

  private minMaxNormalize(nums: number[]): ListValue {
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    if (min === max) {
      return new ListValue(nums.map(() => new NumberValue(0)));
    }
    return new ListValue(nums.map((n) => new NumberValue((n - min) / (max - min))));
  }

  private zscore(nums: number[]): ListValue {
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
    const std = Math.sqrt(variance);
    if (std === 0) {
      return new ListValue(nums.map(() => new NumberValue(0)));
    }
    return new ListValue(nums.map((n) => new NumberValue((n - mean) / std)));
  }

  private detectOutliersIqr(nums: number[]): ListValue {
    const { lowerBound, upperBound } = this.quartileStats(nums);
    const outliers = nums
      .filter((n) => n < lowerBound || n > upperBound)
      .map((n) => new NumberValue(n));
    return new ListValue(outliers);
  }

  private quartileStats(nums: number[]): {
    q1: number;
    q2: number;
    q3: number;
    q4: number;
    iqr: number;
    lowerBound: number;
    upperBound: number;
  } {
    const sorted = [...nums].sort((a, b) => a - b);
    const n = sorted.length;
    const q2 = this.median(sorted);
    const lower = n % 2 === 0 ? sorted.slice(0, n / 2) : sorted.slice(0, Math.floor(n / 2));
    const upper = n % 2 === 0 ? sorted.slice(n / 2) : sorted.slice(Math.floor(n / 2) + 1);
    const q1 = this.median(lower);
    const q3 = this.median(upper);
    const q4 = sorted[sorted.length - 1];
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;

    return { q1, q2, q3, q4, iqr, lowerBound, upperBound };
  }

  private median(nums: number[]): number {
    const n = nums.length;
    const mid = Math.floor(n / 2);
    if (n % 2 === 0) return (nums[mid - 1] + nums[mid]) / 2;
    return nums[mid];
  }

  private toBinary(value: ValueType): 0 | 1 {
    if (value instanceof NumberValue) return value.value > 0 ? 1 : 0;
    const t = value.toPrint().trim().toLowerCase();
    if (["1", "true", "참", "yes", "y"].includes(t)) return 1;
    return 0;
  }

  private confusionStats(pred: ValueType[], actual: ValueType[]) {
    this.assertSameLength(pred, actual);
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let tn = 0;

    for (let i = 0; i < pred.length; i++) {
      const p = this.toBinary(pred[i]);
      const a = this.toBinary(actual[i]);

      if (p === 1 && a === 1) tp += 1;
      else if (p === 1 && a === 0) fp += 1;
      else if (p === 0 && a === 1) fn += 1;
      else tn += 1;
    }

    return { tp, fp, fn, tn };
  }

  private stringKey(value: ValueType): string {
    return value.toPrint();
  }

  private toSet(serialized: string): Set<string> {
    const text = serialized.trim();
    if (text.startsWith("[") && text.endsWith("]")) {
      const body = text.slice(1, -1).trim();
      if (!body) return new Set();
      const items = body.split(",").map((s) => s.trim());
      return new Set(items);
    }
    return new Set([text]);
  }
}
