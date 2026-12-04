import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import User from '@/models/User';
import { normalizePrintSettings } from '@/lib/printTemplate';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const role = (session.user as any)?.role;
    const userId = (session.user as any)?.id;
    const logisticId = role === 'logistic' ? userId : (session.user as any)?.logisticId;

    if (!logisticId) {
      return NextResponse.json({ printSettings: normalizePrintSettings(null) });
    }

    const company = await User.findById(logisticId).select('printSettings name receivingPin').lean() as any;
    return NextResponse.json({
      printSettings: normalizePrintSettings(company?.printSettings),
      companyName: company?.name || '',
      receivingPin: company?.receivingPin || '1234',
    });
  } catch (error: any) {
    console.error('Error fetching print settings:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as any)?.role;
    const userId = (session.user as any)?.id;
    if (role !== 'logistic' && role !== 'superadmin') {
      return NextResponse.json(
        { error: 'Only Logistic Admin can modify print template settings.' },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const body = await req.json();
    const targetLogisticId = role === 'superadmin' && body.logisticId ? body.logisticId : userId;

    const normalized = normalizePrintSettings(body.printSettings || body);
    const updatePayload: Record<string, any> = { printSettings: normalized };

    if (body.receivingPin !== undefined) {
      const pinStr = String(body.receivingPin).trim();
      if (!/^\d{4}$/.test(pinStr)) {
        return NextResponse.json(
          { error: 'Receiving PIN must be exactly 4 digits (e.g. 1234).' },
          { status: 400 }
        );
      }
      updatePayload.receivingPin = pinStr;
    }

    const updated = await User.findByIdAndUpdate(
      targetLogisticId,
      { $set: updatePayload },
      { new: true }
    )
      .select('printSettings receivingPin')
      .lean() as any;

    if (!updated) {
      return NextResponse.json({ error: 'Company account not found' }, { status: 404 });
    }

    return NextResponse.json({
      message: 'Print settings saved successfully',
      printSettings: normalizePrintSettings(updated.printSettings),
      receivingPin: updated.receivingPin || '1234',
    });
  } catch (error: any) {
    console.error('Error updating print settings:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
