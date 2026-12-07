import { generateBookingToken } from "./utils/booking-token.js";

const first = generateBookingToken();
const second = generateBookingToken();

console.log("Token generated:", first.token.length === 64);
console.log("Hash generated:", first.tokenHash.length === 64);
console.log("Different tokens:", first.token !== second.token);
console.log("Expiry:", first.expiresAt);