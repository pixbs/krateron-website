//! The planets of the game for a page: stars, trails and one planet that turns.

use kit::{Picture, Tone};
use rules::planets;

use crate::Screen;
use crate::free::{eased, races};
use crate::map::end;
use crate::near::Near;
use crate::play::hud::Zones;
use crate::play::stage::Stage;
use crate::space::{Camera, draw_stars};
use crate::trails::Trails;

/// Milliseconds until the next planet has the whole sky.
const COMES: f64 = 900.;

pub struct Hero {
    levels: Vec<u32>,
    nears: Vec<Near>,
    at: usize,
    to: Option<(usize, f64)>,
    size: [usize; 2],
    middle: [i32; 2],
    radius: f64,
    zones: Zones,
    /// Here stand words: what lies behind them is hardly seen.
    pub words: Vec<[i32; 4]>,
    seconds: f64,
    pub still: bool,
    pub rgba: Vec<u8>,
    palette: kit::Palette,
}

impl Hero {
    pub fn new(levels: &[u32], points: f32) -> Self {
        let screen = Screen { width: 1440, height: 900, density: points, covered: [0.; 4] };
        Self {
            levels: levels.to_vec(),
            nears: levels.iter().map(|_| Near::default()).collect(),
            at: 0,
            to: None,
            size: [1, 1],
            middle: [0, 0],
            radius: 100.,
            zones: Zones::new(&screen),
            words: Vec::new(),
            seconds: 0.,
            still: false,
            rgba: Vec::new(),
            palette: kit::PALETTE,
        }
    }

    pub fn lay(&mut self, size: [usize; 2], middle: [i32; 2], radius: f64) {
        (self.size, self.middle, self.radius) = (size, middle, radius);
    }

    pub fn prepare(&mut self, i: usize) {
        if !self.nears[i].knows(i) {
            let level = planets().iter().find(|level| level.id == self.levels[i]).expect("a planet");
            self.nears[i].prepare(i, Stage::of(&end(level), races(level)), self.radius, &self.zones);
        }
    }

    pub fn go(&mut self, i: usize) {
        if self.to.is_some() || i == self.at {
            return;
        }
        self.prepare(i);
        if self.still {
            self.at = i;
        } else {
            self.nears[i].comes(-70.);
            self.to = Some((i, 0.));
        }
    }

    pub fn turn(&mut self, east: f64) {
        self.nears[self.at].turned = [east, 0.];
    }

    pub fn hold(&mut self, held: bool) {
        self.nears[self.at].held = held;
    }

    pub fn pull(&mut self, across: i32, down: i32) {
        self.nears[self.at].pull(across, down);
    }

    pub fn moves(&self) -> bool {
        self.to.is_some() || self.nears[self.at].moves()
    }

    pub fn tone(&self, tone: usize) -> u32 {
        let [r, g, b] = self.palette[tone].map(u32::from);
        r << 16 | g << 8 | b
    }

    fn draw(&mut self, i: usize) -> Picture {
        let mut picture = Picture::new(self.size[0], self.size[1], Tone::Night);
        draw_stars(&mut picture, &Camera { at: [0.; 2], zoom: 1. }, self.seconds);
        let trails = Trails {
            middle: self.middle.map(f64::from),
            radius: self.radius + 26.,
            many: 110,
            seconds: self.seconds,
            ..Trails::default()
        };
        trails.draw(&mut picture);
        for [left, top, right, bottom] in self.words.iter().copied() {
            for (x, y) in (top..bottom).flat_map(|y| (left..right).map(move |x| (x, y))) {
                if picture.at(x, y).is_some_and(|tone| tone != Tone::Night) {
                    picture.set(x, y, Tone::Dusk);
                }
            }
        }
        self.nears[i].draw(&mut picture, i, self.middle, self.radius, &self.zones);
        picture
    }

    pub fn frame(&mut self, seconds: f64) {
        if !self.still {
            self.seconds += seconds;
        }
        self.prepare(self.at);
        self.nears[self.at].step(seconds, self.radius, self.still);
        let old = self.draw(self.at);
        old.rgba(&mut self.rgba);
        self.palette = old.palette;
        let Some((i, ms)) = self.to else { return };
        let ms = ms + seconds * 1000.;
        self.nears[i].step(seconds, self.radius, false);
        let new = self.draw(i);
        let corner = (self.size[0] as f64).hypot(self.size[1] as f64);
        let far = eased(ms * 600. / COMES) * corner;
        for (at, pixel) in self.rgba.chunks_exact_mut(4).enumerate() {
            let [x, y] = [at % self.size[0], at / self.size[0]].map(|v| v as f64);
            let away = (x - f64::from(self.middle[0])).hypot(y - f64::from(self.middle[1]));
            if away <= far {
                let tone = if away > far - 1.5 { Tone::Snow } else { new.tones[at] };
                pixel[..3].copy_from_slice(&new.palette[tone as usize]);
            }
        }
        if ms > COMES * 0.45 {
            self.palette = new.palette;
        }
        self.to = if far >= corner || ms > 2. * COMES {
            self.at = i;
            None
        } else {
            Some((i, ms))
        };
    }

    pub fn at(&self) -> usize {
        self.at
    }
}
