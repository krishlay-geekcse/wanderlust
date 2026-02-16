const { name } = require("ejs");
const mongoose = require("mongoose");
const { type } = require("os");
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

const customerSchema = new Schema({
    name: string,
    Order: [
        {
            type: Schema.Types.ObjectId,
            ref: "Order",
        }
    ]
});

const Order = mongoose.model("Order", orderSchema);
const Customer = mongoose.model("Customer", customerSchema);

const addcustomer = async () => {
  let cust1 = new Customer({
    name: "rahul kumar",
  });

  let order1 = await order.findOne({ item: "Laptop" });
  let order2 = await order.findOne({ item: "Phone" });
  
  cust1.Order.push(order1);
  cust1.Order.push(order2);
  let result = await cust1.save();
    console.log(result);

}
// const addOrder = async () => {
//   const res = await Order.insertMany([
//     { item: "Laptop", price: 999 },
//     { item: "Phone", price: 699 },
//     { item: "Tablet", price: 499 },
//   ]);
//   console.log(res);
// };

addOrder();
