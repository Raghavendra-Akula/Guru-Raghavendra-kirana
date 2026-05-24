import { OrderStatus, type DeliveryPartner } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type AddressSnapshot = {
  city?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
};

const ACTIVE_DELIVERY_STATUSES: OrderStatus[] = [
  OrderStatus.ASSIGNED,
  OrderStatus.READY_FOR_PICKUP,
  OrderStatus.OUT_FOR_DELIVERY
];

function toAddressSnapshot(value: unknown): AddressSnapshot {
  if (!value || typeof value !== "object") return {};
  return value as AddressSnapshot;
}

function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
) {
  const earthRadiusKm = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

function partnerScore(params: {
  partner: DeliveryPartner;
  activeLoad: number;
  address: AddressSnapshot;
}) {
  const { partner, activeLoad, address } = params;
  const hasCoordinates =
    typeof address.latitude === "number" &&
    typeof address.longitude === "number" &&
    typeof partner.baseLatitude === "number" &&
    typeof partner.baseLongitude === "number";

  const distance = hasCoordinates
    ? distanceKm(
        { latitude: partner.baseLatitude!, longitude: partner.baseLongitude! },
        { latitude: address.latitude!, longitude: address.longitude! }
      )
    : null;

  const zoneText = `${address.city || ""} ${address.pincode || ""}`.toLowerCase();
  const sameZone =
    partner.currentZone && zoneText.includes(partner.currentZone.toLowerCase());

  const distanceScore = distance === null ? 8 : distance;
  const loadScore = activeLoad * 4;
  const availabilityScore = partner.isAvailable ? 0 : 100;
  const capacityScore = activeLoad >= partner.maxActiveOrders ? 100 : 0;
  const zoneScore = sameZone ? -3 : 3;
  const score = distanceScore + loadScore + availabilityScore + capacityScore + zoneScore;

  return {
    score: Number(score.toFixed(2)),
    distanceKm: distance === null ? null : Number(distance.toFixed(2)),
    reason:
      distance === null
        ? `${activeLoad} active orders, zone ${sameZone ? "matches" : "not matched"}`
        : `${distance.toFixed(1)} km away, ${activeLoad} active orders`
  };
}

export async function getPartnerSuggestions(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      addressSnapshot: true
    }
  });

  if (!order) return [];

  const address = toAddressSnapshot(order.addressSnapshot);
  const partners = await prisma.deliveryPartner.findMany({
    where: { isAvailable: true },
    include: {
      assignedOrders: {
        where: { status: { in: ACTIVE_DELIVERY_STATUSES } },
        select: { id: true }
      }
    }
  });

  return partners
    .map((partner) => {
      const activeLoad = partner.assignedOrders.length;
      const { score, distanceKm, reason } = partnerScore({
        partner,
        activeLoad,
        address
      });

      return {
        id: partner.id,
        name: partner.name,
        phone: partner.phone,
        type: partner.type,
        currentZone: partner.currentZone,
        maxActiveOrders: partner.maxActiveOrders,
        activeLoad,
        score,
        distanceKm,
        reason,
        isOverCapacity: activeLoad >= partner.maxActiveOrders
      };
    })
    .filter((partner) => !partner.isOverCapacity)
    .sort((a, b) => a.score - b.score);
}
