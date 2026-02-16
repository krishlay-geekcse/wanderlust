const mongoose = require("mongoose");
const { Schema } = mongoose;

main()
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/wanderlust");
}

const orderSchema = new Schema({
  item: String,
  price: Number,
});

const Order = mongoose.model("Order", orderSchema);

const addOrder = async () => {
  const res = await Order.insertMany([
    { item: "Laptop", price: 999 },
    { item: "Phone", price: 699 },
    { item: "Tablet", price: 499 },
  ]);
  console.log(res);
};

addOrder();
