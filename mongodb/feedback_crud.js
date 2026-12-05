// ============================================================================
// MongoDB CRUD Demonstration Script — University Canteen Pre-Order System
// Database: canteen_db | Collection: food_feedback
// Run inside mongosh: load("mongodb/feedback_crud.js")
// ============================================================================

db = db.getSiblingDB("canteen_db");

// Clean slate for repeatable demo runs (optional)
db.food_feedback.drop();

// 1. CREATE (insertMany) — Load 22 documents from feedback_seed.json
const fs = require("fs");
const seedDocs = JSON.parse(fs.readFileSync("mongodb/feedback_seed.json", "utf8"));
const manyResult = db.food_feedback.insertMany(seedDocs);
print("insertMany insertedCount:", Object.keys(manyResult.insertedIds).length);

// 2. CREATE (insertOne) — Add one new customer review
const oneResult = db.food_feedback.insertOne({
  _id: "FB201",
  user_id: 12,
  order_id: 103,
  food_item: "Chicken Burger",
  rating: 5,
  comment: "Good quality food and quick pickup.",
  tags: ["fresh", "quick-pickup"],
  created_at: new Date().toISOString()
});
print("insertOne acknowledged:", oneResult.acknowledged, "id:", oneResult.insertedId);

// 3. READ (find) — Display total count and sample reviews
print("Total documents in food_feedback:", db.food_feedback.countDocuments());
print("--- Finding reviews with rating = 5 (first 3) ---");
printjson(db.food_feedback.find({ rating: 5 }).limit(3).toArray());

print("--- Finding newly inserted FB201 ---");
printjson(db.food_feedback.findOne({ _id: "FB201" }));

// 4. UPDATE (updateOne) — Edit rating and comment for FB201
const updateResult = db.food_feedback.updateOne(
  { _id: "FB201" },
  {
    $set: {
      rating: 4,
      comment: "Updated review: good quality food, slightly busy at noon."
    }
  }
);
print("updateOne matched:", updateResult.matchedCount, "modified:", updateResult.modifiedCount);
printjson(db.food_feedback.findOne({ _id: "FB201" }));

// 5. DELETE (deleteOne) — Remove FB201
const deleteResult = db.food_feedback.deleteOne({ _id: "FB201" });
print("deleteOne deletedCount:", deleteResult.deletedCount);
print("Final document count:", db.food_feedback.countDocuments());
