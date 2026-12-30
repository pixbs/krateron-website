#![allow(unsafe_code)]
use std::cell::RefCell;

use game::hero::Hero;

/// Ice, Sand, Moss, Lava, Pearl, Moor.
pub const LEVELS: [u32; 6] = [33, 41, 50, 34, 43, 51];

thread_local! { static HERO: RefCell<Option<Hero>> = const { RefCell::new(None) }; }

fn with<T: Default>(work: impl FnOnce(&mut Hero) -> T) -> T {
    HERO.with_borrow_mut(|hero| hero.as_mut().map(work).unwrap_or_default())
}
#[unsafe(no_mangle)]
pub extern "C" fn start(points: f32) {
    HERO.set(Some(Hero::new(&LEVELS, points)));
}
#[unsafe(no_mangle)]
pub extern "C" fn lay(width: usize, height: usize, x: i32, y: i32, radius: f64) {
    with(|hero| hero.lay([width, height], [x, y], radius));
}
/// `right` of 0 forgets all of them.
#[unsafe(no_mangle)]
pub extern "C" fn words(left: i32, top: i32, right: i32, bottom: i32) {
    with(|hero| if right == 0 { hero.words.clear() } else { hero.words.push([left, top, right, bottom]) });
}
#[unsafe(no_mangle)]
pub extern "C" fn still(on: bool) {
    with(|hero| hero.still = on);
}
#[unsafe(no_mangle)]
pub extern "C" fn prepare(i: usize) {
    with(|hero| hero.prepare(i));
}
#[unsafe(no_mangle)]
pub extern "C" fn go(i: usize) {
    with(|hero| hero.go(i));
}
#[unsafe(no_mangle)]
pub extern "C" fn turn(east: f64) {
    with(|hero| hero.turn(east));
}
#[unsafe(no_mangle)]
pub extern "C" fn hold(on: bool) {
    with(|hero| hero.hold(on));
}
#[unsafe(no_mangle)]
pub extern "C" fn pull(across: i32, down: i32) {
    with(|hero| hero.pull(across, down));
}
#[unsafe(no_mangle)]
pub extern "C" fn frame(seconds: f64) -> *const u8 {
    with(|hero| {
        hero.frame(seconds);
        Some(hero.rgba.as_ptr())
    })
    .unwrap_or(std::ptr::null())
}
#[unsafe(no_mangle)]
pub extern "C" fn moves() -> bool {
    with(|hero| hero.moves())
}
#[unsafe(no_mangle)]
pub extern "C" fn at() -> usize {
    with(|hero| hero.at())
}
#[unsafe(no_mangle)]
pub extern "C" fn tone(i: usize) -> u32 {
    with(|hero| hero.tone(i))
}
