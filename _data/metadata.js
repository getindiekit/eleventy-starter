import process from "node:process";

export default {
  title: "An Indiekit site",
  indiekit: process.env.INDIEKIT_URL || "http://localhost:3000",
};
