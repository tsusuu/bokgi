// 프로 선수가 자기 채널에 직접 공개한 감도와 장비만. 제3자가 모은 값은 넣지 않고, 공개하지 않은 칸은 비운다. { name, v: sens.js의 칸, gear: [[이름, 값]], from: 출처 주소, seen: 확인한 날 }
const seen = '2026-12-24', twitch = (id) => `https://www.twitch.tv/${id}/about`;
export default [
  { name: 'NEEDEX', v: { dpi: 400, look: 50, vert: 1, aim: 50, ads: 35 }, gear: [['DMR·배율', '43'], ['시야각', '95'], ['마우스', 'G PRO X SUPERLIGHT'], ['패드', 'QcK Heavy XXL'], ['키보드', 'MADLIONS 60HE'], ['헤드셋', 'HyperX Cloud II']], from: 'https://www.youtube.com/watch?v=UIrbYNIDAwk', seen },
  { name: 'Perfect1ks', v: { dpi: 400 }, gear: [['마우스', 'Logitech G PRO Superlight'], ['패드', 'Artisan Ninja FX Zero Soft'], ['이어폰', 'Bose QC20'], ['모니터', 'BenQ XL2546 240Hz']], from: twitch('perfect1ks'), seen },
  { name: 'BatulinS', v: {}, gear: [['마우스', 'Logitech G PRO Superlight 2'], ['패드', 'Artisan Ninja FX Zero Soft'], ['키보드', 'SteelSeries Apex Pro'], ['이어폰', 'Bose QC20'], ['모니터', 'ZOWIE XL2546K']], from: twitch('batulins'), seen },
  { name: 'Beami', v: {}, gear: [['마우스', 'Logitech Superlight 2c'], ['패드', 'Pulsar PD170'], ['키보드', 'Tekkusai Titan 75 HE'], ['이어폰', 'SIMGOT EM6L']], from: twitch('beami'), seen },
  { name: 'curexi', v: {}, gear: [['마우스', 'ATK F1 V3'], ['패드', 'VAXEE PD155'], ['모니터', 'BenQ XL2566K 360Hz']], from: twitch('curexi'), seen },
  { name: 'Lukarux', v: {}, gear: [['키보드', 'Wooting'], ['이어폰', 'SIMGOT EM6L'], ['모니터', 'ZOWIE XL2546K 240Hz']], from: twitch('lukarux'), seen },
];
