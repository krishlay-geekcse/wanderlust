const mongoose = require("mongoose");
const { Schema } = mongoose;

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/wanderlust");
  console.log("MongoDB Connected");
}

main().catch((err) => console.log(err));

const userSchema = new Schema({
  username: String,
  email: String,
});

const postSchema = new Schema({
  content: String,
  likes: Number,
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
});

const User = mongoose.model("User", userSchema);
const Post = mongoose.model("Post", postSchema);

const addData = async () => {
  const user1 = new User({
    username: "john_doe",
    email: "john_doe@example.com",
  });
  await user1.save();

  const post1 = new Post({
    content: "This is my first post!",
    likes: 11,
    user: user1._id,
  });
  await post1.save();

  console.log("Data Added");
};

addData()
  .then(() => mongoose.connection.close())
  .catch((err) => {
    console.error(err);
    mongoose.connection.close();
  });
