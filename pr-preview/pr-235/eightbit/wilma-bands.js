import { clock } from './clock.js';

// Bands that played the Wilma over the last five years, newest first, from the shows people
// logged on setlist.fm plus a few Logjam Presents announced there. One headliner a show, each
// band once. A new one goes up on the marquee every day in town, down the list and round again.
export const wilmaBands = [
  // 2026
  'Cameron Whitcomb', 'Osees', 'Steve Earle', 'The Crane Wives', 'Watchhouse', 'Reverend Horton Heat',
  'Trey Anastasio', 'Modest Mouse', 'The California Honeydrops', 'Unknown Mortal Orchestra', 'AFI',
  'Josh Ritter', 'Jeff Tweedy', 'Father John Misty', "Umphrey's McGee", 'INZO', 'San Holo', 'Opiuo',
  'Neko Case', 'Atmosphere',
  // 2025
  'The Mountain Goats', 'Trivium', 'Khruangbin', 'Trapt', 'The Robert Cray Band', 'Zakk Sabbath',
  'Margo Price', 'Between the Buried and Me', 'Charles Wesley Godwin', 'Yung Gravy', 'The Motet',
  'Nation of Language', 'Static-X', 'Hot Tuna', 'Alok', 'flipturn', 'Michael Franti & Spearhead',
  'Silversun Pickups', 'Bela Fleck and the Flecktones', 'Andy Frasco & the U.N.', 'Social Distortion',
  'Blind Melon', 'Cradle of Filth', 'Seether', 'Steel Pulse', 'Victor Wooten', 'Martin Sexton',
  'Bruce Cockburn', 'The Backseat Lovers', 'Pigeons Playing Ping Pong', 'Railroad Earth', 'Hinder',
  // 2024
  'ZZ Ward', 'Queensryche', 'Paul Cauthen', 'Blackberry Smoke', 'Quinn XCII', 'Tycho', 'Mother Mother',
  'Greensky Bluegrass', 'STRFKR', 'Blitzen Trapper', 'Noah Cyrus', 'Lucinda Williams', 'Skillet',
  'Keller Williams', "Old 97's", 'Grace Potter', 'Lotus', 'The Infamous Stringdusters',
  // 2023
  'Kitchen Dwellers', 'Patty Griffin', 'The HU', 'Buckcherry', 'Coheed and Cambria', 'Flogging Molly',
  'Richard Thompson', 'moe.', 'Joseph', 'Frank Turner', 'Theo Katzman', 'Ani DiFranco',
  // 2022
  'The Lil Smokies', 'Steve Vai', "The Wailin' Jennys", 'Todd Snider', 'of Montreal', 'Animal Collective',
  'Marcus King', '10 Years', 'Clutch', 'Beach House', 'MarchFourth', 'Killswitch Engage',
  'Magic City Hippies', 'Hippie Sabotage', 'Yonder Mountain String Band', 'Big Head Todd and the Monsters',
];

// How many days the town has been going at a moment of its life, counting from the first Monday.
export const townDay = time => { const c = clock(time); return c.week * 7 + c.day; };
// The band on the marquee that day.
export const bandOn = time => wilmaBands[townDay(time) % wilmaBands.length];
