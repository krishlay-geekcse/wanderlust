const mongoose = require('mongoose');
const data = require("./data.js");
const Listing = require("./models/listing.js");
const { init } = require('../models/listing');

const mongo_URL = "mongodb://localhost:27017/wanderlust";


main().then(() => {
    console.log("Connected to MongoDB");
}).catch(err => {
    console.error(err);
});
async function main() {
    await mongoose.connect(mongo_URL);
}
const initDB = async () => {
   await listing.deleteMany({});
    await Listing.insertMany(initData.data);
    console.log("Database initialized with sample data");
};
initDB();