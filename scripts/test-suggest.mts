import assert from "node:assert/strict";
import type { CategorySlug, GameMeta } from "../src/games/types.ts";
import { suggestGames } from "../src/lib/suggest.ts";

const game = (slug: string, category: CategorySlug) => ({ slug, category }) as GameMeta;
const games = [game("a", "bulmaca"), game("b", "araba"), game("c", "bulmaca"), game("d", "araba"), game("e", "kelime")];
const order = (slug: string, stars = {}) => suggestGames(games, slug, stars).map((g) => g.slug).join("");

assert.equal(order("b"), "dcea", "önce aynı tür, sonra sıradaki oyunlar");
assert.equal(order("a", { c: 5 }), "bdec", "oynanmamış oyun öne geçer");
assert.equal(order("b", { a: 1, c: 1, d: 1, e: 1 }), "dcea");
assert.equal(order("e").includes("e"), false, "açık oyun önerilmez");
console.log("Oyun önerileri testi geçti.");
