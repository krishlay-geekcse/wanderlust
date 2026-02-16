const express = require('express');
const app = express();
const mongoose = require('mongoose');
const Listing = require('./models/listing.js');
const User = require('./models/user.js');
const path = require('path');
const methodOverride = require('method-override');
const ejsMate = require('ejs-mate');
const session = require('express-session');
const flash = require('connect-flash');
const passport = require('passport');
const LocalStrategy = require('passport-local');
const wrapAsync = require('./utils/wrapAsync');
const ExpressError = require('./utils/ExpressError');

// --------------------
// MongoDB Connection
// --------------------
const mongo_URL = "mongodb://localhost:27017/wanderlust";

mongoose.connect(mongo_URL)
    .then(() => console.log("Connected to MongoDB"))
    .catch(err => console.log(err));

// --------------------
// Middleware & View Engine
// --------------------
app.engine('ejs', ejsMate);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

// Session config
const sessionOptions = {
    secret: "wanderlust-secret-key",
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
    },
};
app.use(session(sessionOptions));
app.use(flash());

// Passport config
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Flash & current user middleware
app.use((req, res, next) => {
    res.locals.currentUser = req.user;
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    next();
});

// Auth middleware
const isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.originalUrl;
        req.flash("error", "You must be logged in!");
        return res.redirect("/login");
    }
    next();
};

// --------------------
// Routes
// --------------------

// Root - redirect to listings
app.get("/", (req, res) => {
    res.redirect("/listings");
});

// ==================== SEARCH ROUTE ====================
app.get("/listings/search", wrapAsync(async (req, res) => {
    const { q } = req.query;
    if (!q) {
        req.flash("error", "Please enter a search term");
        return res.redirect("/listings");
    }
    const allListings = await Listing.find({
        $or: [
            { title: { $regex: q, $options: "i" } },
            { location: { $regex: q, $options: "i" } },
            { country: { $regex: q, $options: "i" } },
            { description: { $regex: q, $options: "i" } },
            { category: { $regex: q, $options: "i" } },
        ],
    });
    res.render("listings/index.ejs", { allListings, searchQuery: q });
}));

// ==================== WHERE / WHEN / WHO FILTER ROUTES ====================

// WHERE - Filter by location/country
app.get("/listings/where", wrapAsync(async (req, res) => {
    const { location } = req.query;
    let allListings;
    if (location) {
        allListings = await Listing.find({
            $or: [
                { location: { $regex: location, $options: "i" } },
                { country: { $regex: location, $options: "i" } },
            ],
        });
    } else {
        allListings = await Listing.find({});
    }
    const allLocations = await Listing.distinct("location");
    const allCountries = await Listing.distinct("country");
    res.render("listings/filter.ejs", {
        allListings,
        filterType: "where",
        filterValue: location || "",
        allLocations,
        allCountries,
        allCategories: [],
    });
}));

// WHEN - Filter by price range (budget-friendly, mid-range, luxury)
app.get("/listings/when", wrapAsync(async (req, res) => {
    const { budget } = req.query;
    let allListings;
    let filterLabel = "";
    if (budget === "budget") {
        allListings = await Listing.find({ price: { $lte: 3000 } });
        filterLabel = "Budget-Friendly (Under ₹3,000)";
    } else if (budget === "mid") {
        allListings = await Listing.find({ price: { $gt: 3000, $lte: 8000 } });
        filterLabel = "Mid-Range (₹3,000 - ₹8,000)";
    } else if (budget === "luxury") {
        allListings = await Listing.find({ price: { $gt: 8000 } });
        filterLabel = "Luxury (Above ₹8,000)";
    } else {
        allListings = await Listing.find({});
        filterLabel = "All Price Ranges";
    }
    res.render("listings/filter.ejs", {
        allListings,
        filterType: "when",
        filterValue: filterLabel,
        allLocations: [],
        allCountries: [],
        allCategories: [],
    });
}));

// WHO - Filter by number of guests / category
app.get("/listings/who", wrapAsync(async (req, res) => {
    const { guests, category } = req.query;
    let query = {};
    if (guests) {
        query.maxGuests = { $gte: parseInt(guests) };
    }
    if (category) {
        query.category = category;
    }
    const allListings = await Listing.find(query);
    const allCategories = [
        "Beachfront", "Mountain", "City", "Countryside",
        "Lakefront", "Desert", "Treehouse", "Castle", "Villa", "Cabin", "Other"
    ];
    res.render("listings/filter.ejs", {
        allListings,
        filterType: "who",
        filterValue: category || (guests ? `${guests}+ guests` : ""),
        allLocations: [],
        allCountries: [],
        allCategories,
    });
}));

// ==================== LISTING CRUD ROUTES ====================

// INDEX
app.get("/listings", wrapAsync(async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index.ejs", { allListings, searchQuery: "" });
}));

// NEW
app.get("/listings/new", isLoggedIn, (req, res) => {
    res.render("listings/new.ejs");
});

// CREATE
app.post("/listings", isLoggedIn, wrapAsync(async (req, res) => {
    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    await newListing.save();
    req.flash("success", "New Listing Created!");
    res.redirect(`/listings/${newListing._id}`);
}));

// SHOW
app.get("/listings/:id", wrapAsync(async (req, res) => {
    const listing = await Listing.findById(req.params.id).populate("owner");
    if (!listing) {
        req.flash("error", "Listing you requested does not exist!");
        return res.redirect("/listings");
    }
    res.render("listings/show.ejs", { listing });
}));

// EDIT
app.get("/listings/:id/edit", isLoggedIn, wrapAsync(async (req, res) => {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
        req.flash("error", "Listing you requested does not exist!");
        return res.redirect("/listings");
    }
    res.render("listings/edit.ejs", { listing });
}));

// UPDATE
app.put("/listings/:id", isLoggedIn, wrapAsync(async (req, res) => {
    const listing = await Listing.findByIdAndUpdate(
        req.params.id,
        req.body.listing,
        { new: true }
    );
    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }
    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${listing._id}`);
}));

// DELETE
app.delete("/listings/:id", isLoggedIn, wrapAsync(async (req, res) => {
    const listing = await Listing.findByIdAndDelete(req.params.id);
    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }
    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
}));

// ==================== AUTH ROUTES ====================

// Signup Form
app.get("/signup", (req, res) => {
    res.render("users/signup.ejs");
});

// Signup
app.post("/signup", wrapAsync(async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const newUser = new User({ email, username });
        const registeredUser = await User.register(newUser, password);
        req.login(registeredUser, (err) => {
            if (err) return next(err);
            req.flash("success", "Welcome to Wanderlust!");
            res.redirect("/listings");
        });
    } catch (e) {
        req.flash("error", e.message);
        res.redirect("/signup");
    }
}));

// Login Form
app.get("/login", (req, res) => {
    res.render("users/login.ejs");
});

// Login
app.post("/login",
    passport.authenticate("local", {
        failureRedirect: "/login",
        failureFlash: true,
    }),
    (req, res) => {
        req.flash("success", "Welcome back to Wanderlust!");
        const redirectUrl = req.session.redirectUrl || "/listings";
        delete req.session.redirectUrl;
        res.redirect(redirectUrl);
    }
);

// Logout
app.get("/logout", (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        req.flash("success", "You are logged out!");
        res.redirect("/listings");
    });
});

// ==================== TEST DATA ====================
app.get("/testlisting", wrapAsync(async (req, res) => {
    await Listing.deleteMany({});

    await Listing.insertMany([
        {
            title: "Himalayan Mountain Lodge",
            description: "Nestled in the snow-capped peaks of the Himalayas, this cozy lodge offers breathtaking views of the mountains.",
            price: 6200,
            location: "Manali, Himachal Pradesh",
            country: "India",
            image: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800",
            category: "Mountain",
            maxGuests: 4,
        },
        {
            title: "Goa Beachfront Paradise Resort",
            description: "Tropical bliss with pristine beaches, water sports, and amazing seafood right at your doorstep.",
            price: 4500,
            location: "Goa",
            country: "India",
            image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800",
            category: "Beachfront",
            maxGuests: 6,
        },
        {
            title: "Udaipur Lake Palace Retreat",
            description: "A luxurious palace retreat on the banks of Lake Pichola with royal Rajasthani hospitality.",
            price: 12000,
            location: "Udaipur, Rajasthan",
            country: "India",
            image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800",
            category: "Lakefront",
            maxGuests: 3,
        },
        {
            title: "Cozy Delhi City Apartment",
            description: "Modern apartment in the heart of Delhi, close to metro, markets, and historical monuments.",
            price: 2500,
            location: "New Delhi",
            country: "India",
            image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
            category: "City",
            maxGuests: 2,
        },
        {
            title: "Kerala Backwater Villa",
            description: "Serene villa surrounded by lush green backwaters of Kerala with houseboat rides included.",
            price: 7500,
            location: "Alleppey, Kerala",
            country: "India",
            image: "https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=800",
            category: "Villa",
            maxGuests: 5,
        },
        {
            title: "Jaisalmer Desert Camp",
            description: "Experience the golden desert of Rajasthan with camel rides, folk music, and starlit dinners.",
            price: 3500,
            location: "Jaisalmer, Rajasthan",
            country: "India",
            image: "https://images.unsplash.com/photo-1542401886-65d6c61db217?w=800",
            category: "Desert",
            maxGuests: 4,
        },
    ]);

    req.flash("success", "Sample listings added successfully!");
    res.redirect("/listings");
}));

// --------------------
// 404 Handler
// --------------------
app.use((req, res, next) => {
    next(new ExpressError("Page Not Found", 404));
});

// --------------------
// GLOBAL ERROR HANDLER
// --------------------
app.use((err, req, res, next) => {
    if (err.name === "CastError") {
        err = new ExpressError("Invalid ID format", 400);
    }
    const { statusCode = 500, message = "Something went wrong" } = err;
    res.status(statusCode).render("error.ejs", { message, statusCode });
});

// --------------------
// Server
// --------------------
app.listen(8080, () => {
    console.log("Server running on port 8080");
});
