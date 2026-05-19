/**
 * Compile-time type assertions for ts-patterns.
 *
 * These tests are verified by `tsc --noEmit` — if the file compiles
 * without errors, the type-level assertions pass.
 */

import type { Branded } from "./brand.js";
import type { Result, Success, Failure } from "./result.js";
import type { Option, Some, None } from "./option.js";

// ---------------------------------------------------------------------------
// Branded Types — Compile-time brand isolation
// ---------------------------------------------------------------------------

const _UserId = createBrandForTypeTests<"UserId">("UserId");
const _Email = createBrandForTypeTests<"Email">("Email");

function createBrandForTypeTests<B extends string>(_name: B) {
  return {
    of<T>(v: T, _validator?: (value: T) => boolean): Branded<T, B> {
      return v as Branded<T, B>;
    },
    unwrap<T extends Branded<unknown, B>>(v: T): T extends Branded<infer U, string> ? U : T {
      return v as T extends Branded<infer U, string> ? U : T;
    },
  };
}

// Brand isolation: cross-brand assignment must produce a type error.
const _uid: Branded<string, "UserId"> = _UserId.of("abc");

// @ts-expect-error — Assigning Email to UserId must fail
const _bad: Branded<string, "UserId"> = _Email.of("test@example.com");

// ---------------------------------------------------------------------------
// Result Type — Compile-time discriminant narrowing
// ---------------------------------------------------------------------------

// Narrowing via _tag
const _result: Result<number, string> = null as unknown as Result<number, string>;

if (_result._tag === "success") {
  // _result.value should be number here
  const _v: number = _result.value;
  void _v;
} else {
  // _result.error should be string here
  const _e: string = _result.error;
  void _e;
}

// Type-level: Success<T> and Failure<E> are proper subtypes
const _s: Success<number> = { _tag: "success", value: 42 };
const _f: Failure<string> = { _tag: "failure", error: "err" };
void (_s satisfies Result<number, string>);
void (_f satisfies Result<number, string>);

// ---------------------------------------------------------------------------
// Option Type — Compile-time discriminant narrowing
// ---------------------------------------------------------------------------

const _option: Option<number> = null as unknown as Option<number>;

if (_option._tag === "some") {
  const _v: number = _option.value;
  void _v;
} else {
  const _none: None = _option;
  void _none;
}

// None is assignable to Option<never>
const _noneVal: None = { _tag: "none" };
void (_noneVal satisfies Option<never>);
void (_noneVal satisfies None);

// Some<T> is assignable to Option<T>
const _someVal: Some<string> = { _tag: "some", value: "hello" };
void (_someVal satisfies Option<string>);

// ---------------------------------------------------------------------------
// Ensure branded types are detected but don't generate value imports
// ---------------------------------------------------------------------------
void (_uid);
void (_result);
void (_option);
