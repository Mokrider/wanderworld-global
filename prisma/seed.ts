import { PrismaClient } from "@prisma/client";
import { DESTINATIONS, HOTELS } from "../lib/data";

const prisma = new PrismaClient();

async function main() {
  // Remove the test listings added earlier
  await prisma.hotel.deleteMany({ where: { slug: { startsWith: "sample-" } } });
  await prisma.destination.updateMany({
    where: { description: "Sample destination for testing." },
    data: { description: null },
  });

  for (const d of DESTINATIONS) {
    await prisma.destination.upsert({
      where: { slug: d.slug },
      update: { name: d.name, country: d.country, tagline: d.tagline, heroImage: d.image },
      create: { slug: d.slug, name: d.name, country: d.country, tagline: d.tagline, heroImage: d.image },
    });
  }

  const dests = await prisma.destination.findMany({ select: { id: true, slug: true } });
  const idBySlug = new Map(dests.map((x) => [x.slug, x.id]));

  let hotelCount = 0;
  for (const h of HOTELS) {
    const destinationId = idBySlug.get(h.destinationSlug);
    if (!destinationId) {
      console.warn(`Skipping ${h.slug}: no destination "${h.destinationSlug}"`);
      continue;
    }
    const data = {
      name: h.name,
      description: h.description,
      city: h.city,
      country: h.country,
      pricePerNight: h.pricePerNight,
      currency: h.currency,
      rating: h.rating,
      reviewCount: h.reviewCount,
      amenities: h.amenities,
      images: h.images,
      totalUnits: h.totalUnits,
      destinationId,
    };
    await prisma.hotel.upsert({
      where: { slug: h.slug },
      update: data,
      create: { id: h.id, slug: h.slug, ...data },
    });
    hotelCount++;
  }

  console.log(`Done: ${DESTINATIONS.length} destinations, ${hotelCount} hotels.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());