// Pretend data for the demo. These addresses are made up.
export const DEMO_ACCOUNT = "0x1111111111111111111111111111111111111111";
export const DEMO_BALANCE = "1.0";

const FRIEND = "0x2222222222222222222222222222222222222222";
const SHOP = "0x3333333333333333333333333333333333333333";
const HOUR = 60 * 60 * 1000;

export const demoSamples = () => [
  { from: DEMO_ACCOUNT, to: SHOP, amount: "0.02", keyword: "books", message: "Two books", time: Date.now() - 3 * HOUR },
  { from: FRIEND, to: DEMO_ACCOUNT, amount: "0.05", keyword: "lunch", message: "My share of lunch", time: Date.now() - 26 * HOUR },
  { from: FRIEND, to: SHOP, amount: "0.01", keyword: "tea", message: "Tea for everyone", time: Date.now() - 50 * HOUR },
];
