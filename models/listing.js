const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const listingSchema = new Schema({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    image: {
        type: String,
        default:
            "https://images.unsplash.com/photo-1501004318641-b39e6451bec6",
        set: (v) =>
            v === ""
                ? "https://images.unsplash.com/photo-1501004318641-b39e6451bec6"
                : v,
    },
    location: {
        type: String,
        required: true,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    country: {
        type: String,
        required: true,
    },
    category: {
        type: String,
        enum: [
            "Beachfront",
            "Mountain",
            "City",
            "Countryside",
            "Lakefront",
            "Desert",
            "Treehouse",
            "Castle",
            "Villa",
            "Cabin",
            "Other",
        ],
        default: "Other",
    },
    maxGuests: {
        type: Number,
        default: 2,
        min: 1,
    },
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
