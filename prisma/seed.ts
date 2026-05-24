import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

const categories = [
  { name: "Vegetables", slug: "vegetables", sortOrder: 1 },
  { name: "Fruits", slug: "fruits", sortOrder: 2 },
  { name: "Dairy", slug: "dairy", sortOrder: 3 },
  { name: "Staples", slug: "staples", sortOrder: 4 },
  { name: "Snacks", slug: "snacks", sortOrder: 5 }
];

const products = [
  {
    categorySlug: "vegetables",
    name: "Tomato",
    slug: "tomato",
    sku: "VEG-TOM-1KG",
    unit: "kg",
    unitSize: "1",
    pricePaise: 3800,
    mrpPaise: 4500,
    stockQuantity: 80,
    description: "Fresh local tomatoes for curries, salads, and chutneys.",
    imageUrl:
      "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=700&q=80",
    isFeatured: true
  },
  {
    categorySlug: "vegetables",
    name: "Potato",
    slug: "potato",
    sku: "VEG-POT-1KG",
    unit: "kg",
    unitSize: "1",
    pricePaise: 3200,
    mrpPaise: 3900,
    stockQuantity: 120,
    description: "Firm potatoes for daily cooking.",
    imageUrl:
      "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=700&q=80",
    isFeatured: true
  },
  {
    categorySlug: "fruits",
    name: "Banana Robusta",
    slug: "banana-robusta",
    sku: "FRT-BAN-12",
    unit: "pcs",
    unitSize: "12",
    pricePaise: 6800,
    mrpPaise: 8000,
    stockQuantity: 60,
    description: "Naturally ripened bananas sold by the dozen.",
    imageUrl:
      "https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=700&q=80",
    isFeatured: true
  },
  {
    categorySlug: "fruits",
    name: "Apple Royal Gala",
    slug: "apple-royal-gala",
    sku: "FRT-APP-1KG",
    unit: "kg",
    unitSize: "1",
    pricePaise: 21000,
    mrpPaise: 24000,
    stockQuantity: 35,
    description: "Crisp and sweet apples for snacking.",
    imageUrl:
      "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=700&q=80",
    isFeatured: false
  },
  {
    categorySlug: "dairy",
    name: "Toned Milk",
    slug: "toned-milk",
    sku: "DRY-MILK-1L",
    unit: "L",
    unitSize: "1",
    pricePaise: 6200,
    mrpPaise: 6500,
    stockQuantity: 100,
    description: "Pasteurised toned milk for daily use.",
    imageUrl:
      "https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=700&q=80",
    isFeatured: true
  },
  {
    categorySlug: "dairy",
    name: "Paneer",
    slug: "paneer",
    sku: "DRY-PANEER-200G",
    unit: "g",
    unitSize: "200",
    pricePaise: 9200,
    mrpPaise: 10500,
    stockQuantity: 45,
    description: "Soft paneer for curries and snacks.",
    imageUrl:
      "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=700&q=80",
    isFeatured: false
  },
  {
    categorySlug: "staples",
    name: "Sona Masoori Rice",
    slug: "sona-masoori-rice",
    sku: "STP-RICE-5KG",
    unit: "kg",
    unitSize: "5",
    pricePaise: 36500,
    mrpPaise: 41000,
    stockQuantity: 40,
    description: "Everyday rice pack for family meals.",
    imageUrl:
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80",
    isFeatured: true
  },
  {
    categorySlug: "snacks",
    name: "Roasted Chana",
    slug: "roasted-chana",
    sku: "SNK-CHANA-250G",
    unit: "g",
    unitSize: "250",
    pricePaise: 5900,
    mrpPaise: 7000,
    stockQuantity: 70,
    description: "Protein-rich roasted chana for quick snacking.",
    imageUrl:
      "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=700&q=80",
    isFeatured: false
  }
];

async function main() {
  const passwordHash = await bcrypt.hash("Admin@12345", 12);
  await prisma.user.upsert({
    where: { email: "admin@grocery.local" },
    update: {
      passwordHash,
      role: Role.ADMIN,
      name: "Store Admin"
    },
    create: {
      email: "admin@grocery.local",
      phone: "9876543210",
      name: "Store Admin",
      passwordHash,
      role: Role.ADMIN,
      phoneVerified: true
    }
  });

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        sortOrder: category.sortOrder,
        isActive: true
      },
      create: category
    });
  }

  const categoryRows = await prisma.category.findMany();
  const categoryBySlug = new Map(categoryRows.map((category) => [category.slug, category]));

  for (const product of products) {
    const { categorySlug, ...productData } = product;
    const category = categoryBySlug.get(categorySlug);
    if (!category) continue;

    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        ...productData,
        categoryId: category.id,
        isActive: true
      },
      create: {
        ...productData,
        categoryId: category.id,
        isActive: true
      }
    });
  }

  const partners = [
    {
      name: "Amit Delivery",
      phone: "9000000001",
      currentZone: "Bengaluru 560001",
      vehicleNumber: "KA01FB1234",
      baseLatitude: 12.9716,
      baseLongitude: 77.5946,
      maxActiveOrders: 5
    },
    {
      name: "Priya Delivery",
      phone: "9000000002",
      currentZone: "Bengaluru 560038",
      vehicleNumber: "KA03FB5678",
      baseLatitude: 12.9784,
      baseLongitude: 77.6408,
      maxActiveOrders: 4
    },
    {
      name: "Rahul Delivery",
      phone: "9000000003",
      currentZone: "Bengaluru 560076",
      vehicleNumber: "KA05FB9012",
      baseLatitude: 12.8996,
      baseLongitude: 77.5946,
      maxActiveOrders: 6
    }
  ];

  for (const partner of partners) {
    await prisma.deliveryPartner.upsert({
      where: { phone: partner.phone },
      update: { ...partner, isAvailable: true },
      create: { ...partner, isAvailable: true }
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
