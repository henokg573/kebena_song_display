require("dotenv").config();

console.log("Environment variables:");
console.log("DB_USER:", process.env.DB_USER);
console.log("DB_PASSWORD:", `"${process.env.DB_PASSWORD}"`); // Show exactly what's read
console.log(
  "DB_PASSWORD length:",
  process.env.DB_PASSWORD ? process.env.DB_PASSWORD.length : 0
);

// Test with different variations
const testCases = [
  { password: process.env.DB_PASSWORD, label: "From .env" },
  { password: "", label: "Empty string" },
  { password: undefined, label: "Undefined" },
  { password: "  ", label: "Spaces only" },
];

testCases.forEach((test) => {
  console.log(`\n${test.label}:`);
  console.log("Value:", `"${test.password}"`);
  console.log("Type:", typeof test.password);
  console.log(
    "Will MySQL accept?",
    test.password === "" ? "Yes (no password)" : "Maybe (has value)"
  );
});
