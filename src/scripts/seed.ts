import mongoose from "mongoose";
import { connectToDatabase } from "../lib/db";
import Product from "../models/Product";

type SeedProduct = {
  name: string;
  category: "sunglasses" | "powerglasses" | "contactlens" | "bluecut";
  price: number;
  tag?: string;
  image: string;
  desc: string;
  shape?: string;
  duration?: string;
  lensType?: string;
};

const sampleProducts: SeedProduct[] = [
  {
    name: "Polarized Retro Aviators",
    category: "sunglasses",
    price: 1200,
    tag: "popular",
    image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&auto=format&fit=crop",
    desc: "Classic metal frame sunglasses with 100% polarized UV protection, protecting your eyes in style.",
    shape: "aviator",
  },
  {
    name: "Oceanic Blue Wayfarer",
    category: "sunglasses",
    price: 950,
    tag: "newin",
    image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=500&auto=format&fit=crop",
    desc: "Stunning blue reflective lenses with thick, lightweight matte acetate frames designed for all-day comfort.",
    shape: "wayfarer",
  },
  {
    name: "Titanium Round Frame",
    category: "powerglasses",
    price: 1500,
    tag: "bestseller",
    image: "https://images.unsplash.com/photo-1509695507497-903c140c43b0?w=500&auto=format&fit=crop",
    desc: "Ultra-lightweight titanium alloy frame with modern circular silhouette. Extremely durable and flexible.",
    shape: "round",
    lensType: "single-vision",
  },
  {
    name: "Classic Tortoiseshell Rectangle",
    category: "powerglasses",
    price: 890,
    tag: "classic",
    image: "https://images.unsplash.com/photo-1511556532299-8f662fc26c06?w=500&auto=format&fit=crop",
    desc: "Timeless tortoiseshell print in a sturdy rectangular shape, great for reading and computer work.",
    shape: "rectangular",
    lensType: "progressive",
  },
  {
    name: "AquaSoft Daily Disposable",
    category: "contactlens",
    price: 650,
    tag: "bestseller",
    image: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=500&auto=format&fit=crop",
    desc: "High water content silicone hydrogel daily lenses for maximum comfort, breathability, and freshness.",
    duration: "daily",
  },
  {
    name: "FreshEyes Monthly Color Set",
    category: "contactlens",
    price: 800,
    tag: "newin",
    image: "https://images.unsplash.com/photo-1508296695146-257a814070b4?w=500&auto=format&fit=crop",
    desc: "Monthly replacement cosmetic contact lenses available in natural shades with high moisture rentention.",
    duration: "monthly",
  },
  {
    name: "CyberShield Anti-Glare",
    category: "bluecut",
    price: 1100,
    tag: "newin",
    image: "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?w=500&auto=format&fit=crop",
    desc: "Premium bluecut lenses to prevent digital eye strain, glare, and fatigue during long screen sessions.",
    shape: "square",
  },
  {
    name: "LiteTech Professional Bluecut",
    category: "bluecut",
    price: 950,
    tag: "popular",
    image: "https://images.unsplash.com/photo-1508296695146-257a814070b4?w=500&auto=format&fit=crop",
    desc: "Invisible blue light blocking lenses set in extremely light and flexible TR90 frames.",
    shape: "round",
  },
];

async function seed() {
  console.log("Starting seed script...");
  try {
    await connectToDatabase();
    console.log("Connected to database successfully!");

    // Upsert demo catalogue items without deleting live products or customer orders.
    console.log(`Upserting ${sampleProducts.length} sample products...`);
    await Product.bulkWrite(sampleProducts.map((product) => ({
      updateOne: {
        filter: { name: product.name, category: product.category },
        update: { $setOnInsert: product },
        upsert: true,
      },
    })));
    console.log("Sample catalogue upsert completed.");
    const p1 = seededProducts[2]; // Titanium Round Frame
    const p2 = seededProducts[6]; // CyberShield Anti-Glare

    const sampleOrders = [
      {
        orderId: "NOC-102934",
        customerName: "Rajesh Hamal",
        customerPhone: "+977 9851023456",
        deliveryAddress: "Baneshwor, Kathmandu",
        prescriptionMethod: "manual",
        manualValues: {
          odSph: "-2.25",
          odCyl: "-0.75",
          odAxis: "170",
          odAdd: "0",
          osSph: "-2.50",
          osCyl: "-0.50",
          osAxis: "180",
          osAdd: "0",
          pd: "64mm",
        },
        cartItems: [
          {
            id: p1._id.toString(),
            name: p1.name,
            price: p1.price,
            quantity: 1,
            category: p1.category,
            image: p1.image,
          },
        ],
        additionalNotes: "Make sure the anti-scratch coating is premium.",
        status: "pending",
      },
      {
        orderId: "NOC-493820",
        customerName: "Sita Kumari",
        customerPhone: "+977 9841987654",
        deliveryAddress: "Patan, Lalitpur",
        prescriptionMethod: "upload",
        prescriptionFileUrl: "https://res.cloudinary.com/new-optic-corner-abdul/image/upload/v1700000000/prescriptions/sample-rx.jpg",
        cartItems: [
          {
            id: p2._id.toString(),
            name: p2.name,
            price: p2.price,
            quantity: 1,
            category: p2.category,
            image: p2.image,
          },
        ],
        additionalNotes: "Deliver after 5 PM if possible.",
        status: "processing",
      },
    ];

    await Order.insertMany(sampleOrders);
    console.log("Seeded orders successfully!");

    console.log("Seeding process completed successfully!");
  } catch (error) {
    console.error("Error running seed script:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("Database connection closed.");
  }
}

seed();
