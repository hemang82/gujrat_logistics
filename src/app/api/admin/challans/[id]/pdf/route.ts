import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Challan from '@/models/Challan';
import '@/models/Booking';
import '@/models/Vehicle';
import '@/models/Driver';
import '@/models/Branch';
import '@/models/User';
import { formatDate } from '@/lib/dateUtils';
import { amountToWords, formatNumber } from '@/lib/currencyUtils';

export const dynamic = 'force-dynamic';

async function fetchLogoAsDataUrl(url: string): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  if (!url) return null;
  if (url.startsWith('data:image/png')) return { dataUrl: url, format: 'PNG' };
  if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) return { dataUrl: url, format: 'JPEG' };
  if (!url.startsWith('http://') && !url.startsWith('https://')) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';
    const arrayBuffer = await res.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    if (contentType.includes('png')) {
      return { dataUrl: `data:image/png;base64,${base64}`, format: 'PNG' };
    }
    if (contentType.includes('jpeg') || contentType.includes('jpg')) {
      return { dataUrl: `data:image/jpeg;base64,${base64}`, format: 'JPEG' };
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    if ((session.user as any).role === 'branch' && (session.user as any).permissions?.challans?.canView === false) {
      return NextResponse.json({ error: 'Forbidden: You do not have permission to view Challans' }, { status: 403 });
    }

    const logisticId = (session.user as any).role === 'logistic' ? (session.user as any).id : (session.user as any).logisticId;
    const branchFilter = (session.user as any).role === 'branch' ? { branch: (session.user as any).branch } : {};

    const challan = (await Challan.findOne({ _id: id, logisticId, ...branchFilter, isDeleted: false })
      .populate({
        path: 'bookings',
        select: 'lrNumber bookingDate consignor consignee pickupLocation deliveryLocation charges items rateType destinationBranch paymentCondition',
        populate: { path: 'destinationBranch', select: 'name code' },
      })
      .populate('truckNo', 'vehicleNumber')
      .populate('driverName', 'name')
      .populate('branch', 'name code address city state pincode phone gstNumber')
      .populate('lrToBranch', 'name code')
      .populate('memoDestinationBranch', 'name code')
      .populate('logisticId', 'name phone companyLogo gstNumber panNumber')
      .lean()) as any;

    if (!challan) {
      return NextResponse.json({ error: 'Challan not found' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const isCrossing = searchParams.get('type') === 'crossing' || challan.bookingCrossing === 'Crossing';
    const docBadgeLabel = isCrossing ? 'CROSSING MEMO' : 'DISPATCH CHALLAN';
    const headingLabel = isCrossing ? 'CROSSING MEMO' : 'CHALLAN';

    const sessionLogisticName = (session.user as any)?.logisticName || 'Trust Logistic';
    const logisticName = String(challan.logisticId?.name || sessionLogisticName);
    const companyLogoUrl = challan.logisticId?.companyLogo || '';
    const companyInitials =
      logisticName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w: string) => w[0]?.toUpperCase())
        .join('') || 'TL';

    const companyAddress = [
      challan.branch?.address,
      challan.branch?.city,
      challan.branch?.state,
      challan.branch?.pincode,
    ]
      .filter(Boolean)
      .join(', ');
    const companyGstin = challan.logisticId?.gstNumber || challan.branch?.gstNumber || '';
    const companyPhone = challan.logisticId?.phone || challan.branch?.phone || '';

    const branchCode = challan.branch?.code || 'ASL';
    const challanCodeNo = `${branchCode}-${challan.challanNumber}`;
    const challanDateStr = formatDate(challan.challanDate);
    const fromName = String(challan.branch?.name || challan.branch || 'N/A').toUpperCase();
    const toName = String(challan.memoDestinationBranch?.name || challan.memoDestinationBranch || 'All Branches').toUpperCase();
    const truckNoStr = String(challan.truckNo?.vehicleNumber || challan.truckNo || 'N/A').toUpperCase();
    const rawDriver = String(challan.driverName?.name || challan.driverName || 'N/A');
    const driverNameStr = rawDriver
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = 210;
    const margin = 10;
    const contentWidth = pageWidth - margin * 2; // 190mm

    // Brand colors
    const BRAND: [number, number, number] = [15, 118, 110]; // #0F766E
    const SLATE_900: [number, number, number] = [15, 23, 42];
    const SLATE_700: [number, number, number] = [51, 65, 85];
    const SLATE_600: [number, number, number] = [71, 85, 105];
    const SLATE_500: [number, number, number] = [100, 116, 139];
    const SLATE_300: [number, number, number] = [203, 213, 225];
    const SLATE_200: [number, number, number] = [226, 232, 240];
    const SLATE_50: [number, number, number] = [248, 250, 252];
    const BRAND_TINT: [number, number, number] = [240, 249, 248];

    // Timestamp top-left
    const nowStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_500);
    doc.text(nowStr, margin, 9);

    // SaaS Header Box
    const headerY = 12;
    const headerH = 22;
    const rightPanelW = 48;
    const rightPanelX = margin + contentWidth - rightPanelW;

    doc.setFillColor(...SLATE_50);
    doc.roundedRect(margin, headerY, contentWidth, headerH, 2, 2, 'F');
    doc.setFillColor(...BRAND_TINT);
    doc.rect(rightPanelX, headerY, rightPanelW, headerH, 'F');

    doc.setDrawColor(...SLATE_300);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, headerY, contentWidth, headerH, 2, 2, 'S');
    doc.setDrawColor(...SLATE_200);
    doc.line(rightPanelX, headerY, rightPanelX, headerY + headerH);

    // Logo / Initials
    const logoX = margin + 3.5;
    const logoY = headerY + 4.5;
    const logoSize = 13;
    const logoData = await fetchLogoAsDataUrl(companyLogoUrl);
    if (logoData) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(logoX, logoY, logoSize, logoSize, 1.5, 1.5, 'FD');
      doc.addImage(logoData.dataUrl, logoData.format, logoX + 0.8, logoY + 0.8, logoSize - 1.6, logoSize - 1.6);
    } else {
      doc.setFillColor(...BRAND);
      doc.roundedRect(logoX, logoY, logoSize, logoSize, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text(companyInitials, logoX + logoSize / 2, logoY + 8.3, { align: 'center' });
    }

    // Left Company Info
    const infoTextX = logoX + logoSize + 3.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...SLATE_900);
    doc.text(logisticName.toUpperCase(), infoTextX, headerY + 7.5);

    if (companyAddress) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(...SLATE_600);
      const maxAddrW = rightPanelX - infoTextX - 4;
      const addrLines = doc.splitTextToSize(companyAddress, maxAddrW);
      doc.text(addrLines[0] || '', infoTextX, headerY + 12.5);
    }

    const metaParts: string[] = [];
    if (companyGstin) metaParts.push(`GSTIN: ${companyGstin}`);
    if (companyPhone) metaParts.push(`Phone: ${companyPhone}`);
    if (metaParts.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...SLATE_700);
      doc.text(metaParts.join('   •   '), infoTextX, headerY + 17.8);
    }

    // Right Header Panel
    const rightTextX = margin + contentWidth - 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND);
    doc.text(docBadgeLabel, rightTextX, headerY + 6.8, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...SLATE_900);
    doc.text(challanCodeNo.toUpperCase(), rightTextX, headerY + 13, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...SLATE_600);
    doc.text(`Date: ${challanDateStr}`, rightTextX, headerY + 18, { align: 'right' });

    // Centered Heading
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...BRAND);
    doc.text(headingLabel, pageWidth / 2, 42, { align: 'center', charSpace: 1.4 });

    // 2-Column Info Grid
    const infoStartY = 49;
    const rowGap = 5.5;
    const leftX = margin + 2;
    const rightColX = margin + 105;

    const drawInfoRow = (x: number, y: number, label: string, value: string, labelW = 25) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...SLATE_600);
      doc.text(label, x, y);
      doc.text(':', x + labelW, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...SLATE_900);
      doc.text(value, x + labelW + 3.5, y);
    };

    drawInfoRow(leftX, infoStartY, 'From', fromName);
    drawInfoRow(leftX, infoStartY + rowGap, 'Truck No', truckNoStr);
    drawInfoRow(leftX, infoStartY + rowGap * 2, 'Driver Name', driverNameStr);

    drawInfoRow(rightColX, infoStartY, 'Challan No', challanCodeNo.toUpperCase(), 23);
    drawInfoRow(rightColX, infoStartY + rowGap, 'To', toName, 23);
    drawInfoRow(rightColX, infoStartY + rowGap * 2, 'Date', challanDateStr, 23);

    // Prepare Table Rows & Totals
    const bookings = challan.bookings || [];
    let totalPkgs = 0;
    let totalWeight = 0;
    let totalFreight = 0;
    let totalToPay = 0;
    let totalPaid = 0;
    let totalTbb = 0;

    const ellipsize = (text: string, maxWidthMm: number, fontSizePt: number): string => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSizePt);
      if (doc.getTextWidth(text) <= maxWidthMm) return text;
      let trimmed = text;
      while (trimmed.length > 1 && doc.getTextWidth(`${trimmed}...`) > maxWidthMm) {
        trimmed = trimmed.slice(0, -1);
      }
      return `${trimmed.trimEnd()}...`;
    };

    const rows = bookings.map((b: any) => {
      const pkgs = b.items?.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0) || 1;
      const weight = b.items?.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0) || 0;
      const lrTotal = Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0;
      const lrFreight = Number(b.charges?.freightAmount) || 0;
      const station = String(
        b.destinationBranch?.name ||
          b.destinationBranch?.code ||
          (b.deliveryLocation?.length !== 24 ? b.deliveryLocation : null) ||
          'N/A'
      ).toUpperCase();

      totalPkgs += pkgs;
      totalWeight += weight;
      totalFreight += lrFreight;
      if (b.paymentCondition === 'to_pay') totalToPay += lrTotal;
      if (b.paymentCondition === 'paid') totalPaid += lrTotal;
      if (b.paymentCondition === 'tbb') totalTbb += lrTotal;

      return [
        String(b.lrNumber || ''),
        ellipsize(String(b.consignor?.name || 'N/A'), 28.5, 7.8),
        ellipsize(String(b.consignee?.name || 'N/A'), 28.5, 7.8),
        String(pkgs),
        `${weight} KG`,
        formatNumber(lrFreight),
        b.paymentCondition === 'to_pay' ? formatNumber(lrTotal) : '-',
        b.paymentCondition === 'paid' ? formatNumber(lrTotal) : '-',
        b.paymentCondition === 'tbb' ? formatNumber(lrTotal) : '-',
        station,
        '',
      ];
    });

    autoTable(doc, {
      startY: 66,
      tableWidth: contentWidth,
      margin: { left: margin, right: margin, top: 10, bottom: 12 },
      theme: 'grid',
      showHead: 'everyPage',
      showFoot: 'lastPage',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        textColor: [30, 41, 59],
        lineColor: SLATE_300,
        lineWidth: 0.25,
        cellPadding: { top: 2, right: 1.2, bottom: 2, left: 1.2 },
        valign: 'middle',
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: SLATE_700,
        fontStyle: 'bold',
        fontSize: 7.2,
      },
      footStyles: {
        fillColor: SLATE_50,
        textColor: SLATE_900,
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      head: [[
        { content: 'LR NO', styles: { halign: 'left' } },
        { content: 'CONSIGNOR', styles: { halign: 'left' } },
        { content: 'CONSIGNEE', styles: { halign: 'left' } },
        { content: 'PKGS', styles: { halign: 'center' } },
        { content: 'WEIGHT', styles: { halign: 'center' } },
        { content: 'FREIGHT', styles: { halign: 'right' } },
        { content: 'TO PAY', styles: { halign: 'right', textColor: [194, 65, 12] } },
        { content: 'PAID', styles: { halign: 'right', textColor: [4, 120, 87] } },
        { content: 'T.B.B', styles: { halign: 'right', textColor: [29, 78, 216] } },
        { content: 'STATION', styles: { halign: 'left' } },
        { content: 'REFUND', styles: { halign: 'right' } },
      ]],
      body: rows.length > 0 ? rows : [[{ content: 'No bookings loaded on this challan.', colSpan: 11, styles: { halign: 'center', textColor: SLATE_500 } }]],
      foot: [[
        { content: `TOTAL LRS: ${bookings.length}`, colSpan: 2, styles: { halign: 'left', textColor: SLATE_900 } },
        { content: 'TOTAL:', styles: { halign: 'right', textColor: SLATE_600 } },
        { content: String(totalPkgs), styles: { halign: 'center', textColor: BRAND } },
        { content: `${totalWeight} KG`, styles: { halign: 'center', textColor: BRAND } },
        { content: formatNumber(totalFreight), styles: { halign: 'right', textColor: BRAND } },
        { content: formatNumber(totalToPay), styles: { halign: 'right', textColor: [234, 88, 12] } },
        { content: formatNumber(totalPaid), styles: { halign: 'right', textColor: [5, 150, 105] } },
        { content: formatNumber(totalTbb), styles: { halign: 'right', textColor: [37, 99, 235] } },
        { content: '' },
        { content: '' },
      ]],
      columnStyles: {
        0: { cellWidth: 13, halign: 'left', fontStyle: 'bold', textColor: BRAND },
        1: { cellWidth: 31, halign: 'left', fontSize: 7.8 },
        2: { cellWidth: 31, halign: 'left', fontSize: 7.8 },
        3: { cellWidth: 11, halign: 'center' },
        4: { cellWidth: 15, halign: 'center' },
        5: { cellWidth: 15, halign: 'right', fontStyle: 'bold' },
        6: { cellWidth: 15, halign: 'right', fontStyle: 'bold', textColor: [234, 88, 12] },
        7: { cellWidth: 13, halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105] },
        8: { cellWidth: 12, halign: 'right', fontStyle: 'bold', textColor: [37, 99, 235] },
        9: { cellWidth: 19, halign: 'left', fontStyle: 'bold', textColor: BRAND },
        10: { cellWidth: 15, halign: 'right' },
      },
    });

    let currentY = ((doc as any).lastAutoTable?.finalY || 90) + 5;
    if (currentY + 58 > 287) {
      doc.addPage();
      currentY = 14;
    }

    // Remarks Strip
    const remarkText =
      challan.remark && challan.remark.trim().toLowerCase() !== 'no reamrks'
        ? challan.remark.trim()
        : 'No remarks';
    doc.setFillColor(...SLATE_50);
    doc.setDrawColor(...SLATE_300);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, currentY, contentWidth, 8, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_500);
    doc.text('REMARKS:', margin + 3, currentY + 5.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...SLATE_700);
    doc.text(remarkText, margin + 20, currentY + 5.2);

    currentY += 11.5;

    // Summary & Freight Settlement Box
    const collectTotal = totalPaid + totalToPay;
    const truckFreightVal = Number(challan.truckFreight) || 0;
    const advanceVal = Number(challan.advanceAmount) || 0;
    const balanceVal = Math.max(0, truckFreightVal - advanceVal);

    const boxH = 21;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 1.5, 1.5, 'S');
    doc.setFillColor(...SLATE_50);
    doc.rect(margin, currentY, contentWidth, 7, 'F');
    doc.setDrawColor(...SLATE_200);
    doc.line(margin, currentY + 7, margin + contentWidth, currentY + 7);
    doc.line(margin, currentY + 14, margin + contentWidth, currentY + 14);
    doc.setDrawColor(...SLATE_300);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 1.5, 1.5, 'S');

    // Row 1: In Words
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_500);
    doc.text('In Words:', margin + 3, currentY + 4.7);
    doc.setTextColor(...SLATE_900);
    doc.text(amountToWords(collectTotal), margin + 19, currentY + 4.7);

    // Row 2: Paid | ToPay | TOTAL
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...SLATE_700);
    const line2Text = `Paid : ${formatNumber(totalPaid)}   |   ToPay : ${formatNumber(totalToPay)}   |   TOTAL = ${formatNumber(collectTotal)}`;
    doc.setFont('helvetica', 'bold');
    doc.text(line2Text, margin + 3, currentY + 11.7);

    // Row 3: Truck Freight | Advance | Balance
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE_700);
    const tfStr = truckFreightVal > 0 ? formatNumber(truckFreightVal) : '';
    const advStr = advanceVal > 0 ? formatNumber(advanceVal) : '';
    const line3Text = `Truck Freight : ${tfStr}   |   Advance : ${advStr}   |   Balance : ${formatNumber(balanceVal)}`;
    doc.text(line3Text, margin + 3, currentY + 18.7);

    currentY += boxH + 10;

    // Divider & 3 Signatures
    doc.setDrawColor(...SLATE_200);
    doc.line(margin, currentY, margin + contentWidth, currentY);

    const sigY = currentY + 15;
    doc.setDrawColor(...SLATE_300);
    doc.line(margin + 6, sigY, margin + 48, sigY);
    doc.line(margin + 74, sigY, margin + 116, sigY);
    doc.line(margin + 142, sigY, margin + 184, sigY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_600);
    doc.text("DRIVER'S SIGNATURE", margin + 27, sigY + 4.5, { align: 'center' });
    doc.text('LOADED BY', margin + 95, sigY + 4.5, { align: 'center' });
    doc.setTextColor(...BRAND);
    doc.text(`FOR ${logisticName.toUpperCase()}`, margin + 163, sigY + 4.5, { align: 'center' });

    const pdfArrayBuffer = doc.output('arraybuffer');
    const filename = `${challanCodeNo.toUpperCase()}.pdf`;

    return new NextResponse(pdfArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('Challan PDF Error:', error);
    return NextResponse.json({ error: 'Failed to generate Challan PDF', details: error.message }, { status: 500 });
  }
}
