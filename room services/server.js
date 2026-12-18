import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());


const roomSchema = new mongoose.Schema({
  roomNumber: { type: Number, required: true, unique: true },
  roomType: {
    type: String,
    required: true,
    enum: ["Single", "Double", "Deluxe"],
  },
  pricePerNight: { type: Number, required: true, min: 0 },
  capacity: { type: Number, required: true, min: 1 },
  amenities: { type: [String], default: [] },
  status: {
    type: String,
    enum: ["Available", "Maintenance"],
    default: "Available",
  },
  createdAt: { type: Date, default: Date.now },
});

const Room = mongoose.model("Room", roomSchema);

const validId = (id) => mongoose.Types.ObjectId.isValid(id);


app.get("/", (req, res) => {
  res.json({ message: "Hotel Room Booking API is running" });
});


app.post("/api/rooms", async (req, res) => {
  try {
    const room = await Room.create(req.body);
    res.status(201).json(room);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Room number already exists" });
    }
    res.status(400).json({ message: err.message });
  }
});


app.get("/api/rooms", async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.roomType) filter.roomType = req.query.roomType;
    res.json(await Room.find(filter));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


app.get("/api/rooms/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid room id" });
    }
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: "Room not found" });
    res.json(room);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.put("/api/rooms/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid room id" });
    }
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!room) return res.status(404).json({ message: "Room not found" });
    res.json(room);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Room number already exists" });
    }
    res.status(400).json({ message: err.message });
  }
});


app.delete("/api/rooms/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid room id" });
    }
    const room = await Room.findByIdAndDelete(req.params.id);
    if (!room) return res.status(404).json({ message: "Room not found" });
    res.json({ message: "Room deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});


app.use((err, req, res, next) => {
  res.status(500).json({ message: err.message });
});

await connectDB();
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));