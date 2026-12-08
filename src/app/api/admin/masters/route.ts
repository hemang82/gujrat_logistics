import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import PackagingMaster from '@/models/PackagingMaster';
import ItemDescriptionMaster from '@/models/ItemDescriptionMaster';
import { getLogisticQuery } from '@/lib/apiAuth';

function dedupeMasterItems(items: any[]) {
  const seen = new Map<string, any>();
  for (const item of items) {
    const cleanName = item?.name?.trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, { ...item, name: cleanName });
    } else {
      existing.usageCount = (existing.usageCount || 0) + (item.usageCount || 0);
    }
  }
  return Array.from(seen.values()).sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0) || a.name.localeCompare(b.name));
}

// GET: List all masters with search + type filter
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'packaging'; // 'packaging' | 'description' | 'all'
    const q = searchParams.get('q') || '';
    const suggest = searchParams.get('suggest') === 'true';

    const tenantQuery = (await getLogisticQuery(req)) || {};
    const baseQuery: any = { isActive: true, ...tenantQuery };

    if (q) baseQuery.name = { $regex: q, $options: 'i' };

    if (type === 'all') {
      const [packaging, description] = await Promise.all([
        PackagingMaster.find(baseQuery).select('name usageCount').sort({ usageCount: -1, name: 1 }).limit(300).lean(),
        ItemDescriptionMaster.find(baseQuery).select('name usageCount').sort({ usageCount: -1, name: 1 }).limit(300).lean(),
      ]);
      return NextResponse.json({
        packaging: dedupeMasterItems(packaging),
        description: dedupeMasterItems(description),
      });
    }

    const Model = type === 'packaging' ? PackagingMaster : ItemDescriptionMaster;
    const items = await Model.find(baseQuery)
      .sort({ usageCount: -1, name: 1 })
      .limit(suggest ? 25 : 250)
      .lean();

    return NextResponse.json(suggest ? dedupeMasterItems(items).slice(0, 15) : items);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST: Create new master entry
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectToDatabase();

    const body = await req.json();

    let logisticId;
    if ((session.user as any).role === 'superadmin' && body.logisticId) {
      logisticId = body.logisticId;
    } else if ((session.user as any).role === 'logistic') {
      logisticId = (session.user as any).id;
    } else if ((session.user as any).logisticId) {
      logisticId = (session.user as any).logisticId;
    }

    // Handle bulk insertion
    if (body.items && Array.isArray(body.items)) {
      for (const item of body.items) {
        if (!item.name || !item.name.trim()) continue;
        const Model = item.type === 'packaging' ? PackagingMaster : ItemDescriptionMaster;
        const checkQuery: any = { name: item.name.trim() };
        if (logisticId) checkQuery.logisticId = logisticId;
        
        const existing = await Model.findOne(checkQuery);
        if (existing) {
          existing.usageCount += 1;
          await existing.save();
        } else {
          await Model.create({ name: item.name.trim(), logisticId });
        }
      }
      return NextResponse.json({ success: true }, { status: 201 });
    }

    // Fallback for single insertion
    const { type, name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Please enter Name' }, { status: 400 });
    }

    const Model = type === 'packaging' ? PackagingMaster : ItemDescriptionMaster;

    const checkQuery: any = { name: name.trim() };
    if (logisticId) checkQuery.logisticId = logisticId;

    // Upsert: if exists increment usageCount, else create new
    const existing = await Model.findOne(checkQuery);
    if (existing) {
      existing.usageCount += 1;
      await existing.save();
      return NextResponse.json(existing);
    }

    const newEntry = await Model.create({ name: name.trim(), logisticId });
    return NextResponse.json(newEntry, { status: 201 });
  } catch (err: any) {
    if (err.code === 11000) {
      return NextResponse.json({ error: 'Entry already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
