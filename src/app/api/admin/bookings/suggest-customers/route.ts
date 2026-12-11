import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Booking from '@/models/Booking';
import Client from '@/models/Client';
import { getLogisticQuery } from '@/lib/apiAuth';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();
    const preload = searchParams.get('preload') === 'true';

    if (!preload && q.length < 2) {
      return NextResponse.json([]);
    }

    await connectToDatabase();
    const tenantQuery = (await getLogisticQuery(request)) || {};
    const regex = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;

    const bookingFilter: any = {
      ...tenantQuery,
      isDeleted: { $ne: true },
      ...(regex ? { $or: [{ 'consignor.name': regex }, { 'consignee.name': regex }] } : {}),
    };

    const clientFilter: any = {
      ...tenantQuery,
      isDeleted: false,
      ...(regex ? { name: regex } : {}),
    };

    const [bookings, clients] = await Promise.all([
      Booking.find(bookingFilter)
        .select('consignor.name consignor.phone consignor.gstNumber consignee.name consignee.phone consignee.gstNumber')
        .sort({ createdAt: -1 })
        .limit(preload ? 250 : 100)
        .lean(),
      Client.find(clientFilter)
        .select('name phone gstin packagingRates')
        .sort({ createdAt: -1 })
        .limit(preload ? 150 : 50)
        .lean(),
    ]);

    const suggestionsMap = new Map<string, { name: string; phone: string; gst: string; packagingRates?: any[] }>();

    const addParty = (rawName?: string, phone?: string, gst?: string, packagingRates?: any[]) => {
      const cleanName = rawName?.trim();
      if (!cleanName) return;
      const nameKey = cleanName.toLowerCase();
      const existing = suggestionsMap.get(nameKey);
      if (!existing) {
        suggestionsMap.set(nameKey, {
          name: cleanName,
          phone: (phone && phone !== '0000000000') ? phone : '',
          gst: gst || '',
          ...(Array.isArray(packagingRates) && packagingRates.length > 0 ? { packagingRates } : {}),
        });
      } else {
        if (!existing.phone && phone && phone !== '0000000000') existing.phone = phone;
        if (!existing.gst && gst) existing.gst = gst;
        if (!existing.packagingRates && Array.isArray(packagingRates) && packagingRates.length > 0) {
          existing.packagingRates = packagingRates;
        }
      }
    };

    // Load clients first (high accuracy + custom rate card)
    for (const client of clients as any[]) {
      addParty(client.name, client.phone, client.gstin, client.packagingRates);
    }

    // Load recent bookings
    for (const b of bookings as any[]) {
      if (b.consignor?.name && (!regex || regex.test(b.consignor.name))) {
        addParty(b.consignor.name, b.consignor.phone, b.consignor.gstNumber);
      }
      if (b.consignee?.name && (!regex || regex.test(b.consignee.name))) {
        addParty(b.consignee.name, b.consignee.phone, b.consignee.gstNumber);
      }
    }

    const results = Array.from(suggestionsMap.values()).slice(0, preload ? 250 : 20);
    return NextResponse.json(results);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
