import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ---------- Room model ----------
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

// ---------- Customer model ----------
const customerSchema = new mongoose.Schema({
  customerName: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, "Invalid email address"],
  },
  phone: {
    type: String,
    required: true,
    match: [/^\+?[0-9]{10,13}$/, "Invalid phone number"],
  },
  address: { type: String, required: true, trim: true },
  idProofType: {
    type: String,
    required: true,
    enum: ["Aadhaar", "Passport", "Driving Licence"],
  },
  createdAt: { type: Date, default: Date.now },
});

const Customer = mongoose.model("Customer", customerSchema);

// ---------- Booking model ----------
const bookingSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  checkInDate: { type: Date, required: true },
  checkOutDate: { type: Date, required: true },
  numberOfGuests: { type: Number, required: true, min: 1 },
  totalAmount: { type: Number, required: true, min: 0 },
  bookingStatus: {
    type: String,
    enum: ["Confirmed", "Cancelled"],
    default: "Confirmed",
  },
  bookingDate: { type: Date, default: Date.now },
});

const Booking = mongoose.model("Booking", bookingSchema);

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// ---------- Routes ----------
app.get("/", (req, res) => {
  res.json({ message: "Hotel Room Booking API is running" });
});

// Create room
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

// Get all rooms (optional filters: ?status=Available&roomType=Deluxe)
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

// Get room by ID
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

// Update room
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

// Delete room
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

// ---------- Customer routes ----------

// Register customer
app.post("/api/customers", async (req, res) => {
  try {
    const customer = await Customer.create(req.body);
    res.status(201).json(customer);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    res.status(400).json({ message: err.message });
  }
});

// Get all customers
app.get("/api/customers", async (req, res) => {
  try {
    res.json(await Customer.find());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get customer by ID
app.get("/api/customers/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid customer id" });
    }
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update customer
app.put("/api/customers/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid customer id" });
    }
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    res.status(400).json({ message: err.message });
  }
});

// Delete customer
app.delete("/api/customers/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid customer id" });
    }
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json({ message: "Customer deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Booking routes ----------

// Create a room booking
app.post("/api/bookings", async (req, res) => {
  try {
    const { customerId, roomId, checkInDate, checkOutDate, numberOfGuests } = req.body;

    if (!customerId || !roomId || !checkInDate || !checkOutDate || !numberOfGuests) {
      return res.status(400).json({
        message:
          "customerId, roomId, checkInDate, checkOutDate and numberOfGuests are required",
      });
    }
    if (!validId(customerId) || !validId(roomId)) {
      return res.status(400).json({ message: "Invalid customerId or roomId" });
    }

    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    if (isNaN(checkIn) || isNaN(checkOut)) {
      return res.status(400).json({ message: "Invalid check-in or check-out date" });
    }
    if (checkOut <= checkIn) {
      return res
        .status(400)
        .json({ message: "Check-out date must be after check-in date" });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ message: "Room not found" });

    if (room.status !== "Available") {
      return res.status(400).json({ message: "Room is under maintenance" });
    }
    if (numberOfGuests > room.capacity) {
      return res
        .status(400)
        .json({ message: `Room capacity is ${room.capacity} guests` });
    }

    // Reject overlapping confirmed bookings for the same room
    const clash = await Booking.findOne({
      roomId,
      bookingStatus: "Confirmed",
      checkInDate: { $lt: checkOut },
      checkOutDate: { $gt: checkIn },
    });
    if (clash) {
      return res
        .status(409)
        .json({ message: "Room is already booked for these dates" });
    }

    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    const totalAmount = nights * room.pricePerNight;

    const booking = await Booking.create({
      customerId,
      roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      numberOfGuests,
      totalAmount,
    });
    res.status(201).json(booking);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get all bookings
app.get("/api/bookings", async (req, res) => {
  try {
    res.json(await Booking.find().populate("customerId").populate("roomId"));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get bookings by customer
app.get("/api/bookings/customer/:customerId", async (req, res) => {
  try {
    if (!validId(req.params.customerId)) {
      return res.status(400).json({ message: "Invalid customer id" });
    }
    const bookings = await Booking.find({ customerId: req.params.customerId })
      .populate("customerId")
      .populate("roomId");
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get booking by ID
app.get("/api/bookings/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking id" });
    }
    const booking = await Booking.findById(req.params.id)
      .populate("customerId")
      .populate("roomId");
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Cancel booking
app.put("/api/bookings/:id/cancel", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking id" });
    }
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (booking.bookingStatus === "Cancelled") {
      return res.status(400).json({ message: "Booking is already cancelled" });
    }
    booking.bookingStatus = "Cancelled";
    await booking.save();
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Unhandled errors
app.use((err, req, res, next) => {
  res.status(500).json({ message: err.message });
});

// ---------- Start ----------
await connectDB();
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));