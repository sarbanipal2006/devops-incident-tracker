const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/ucdser");

const email = (process.argv[2] || "").toLowerCase();

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const user = await User.findOneAndUpdate({ email }, { role: "Admin" }, { new: true });
    console.log(user ? `${user.email} is now Admin` : "User not found");
  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
  }
})();