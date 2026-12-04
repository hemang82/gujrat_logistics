import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import LorryHire from '@/models/LorryHire';
import '@/models/Challan';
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

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    if ((session.user as any).role === 'branch' && (session.user as any).permissions?.challans?.canView === false) {
      return NextResponse.json({ error: 'Forbidden: You do not have permission to view Lorry Hire' }, { status: 403 });
    }

    const logisticId = (session.user as any).role === 'logistic' ? (session.user as any).id : (session.user as any).logisticId;

    const lorryHire = (await LorryHire.findOne({ _id: id, logisticId, isDeleted: false })
      .populate('fromBranch', 'name code address city state pincode phone gstNumber')
      .populate('toBranch', 'name code')
      .populate('truckNo', 'vehicleNumber vehicleType')
      .populate('driver', 'name phone')
      .populate('balancePaidBy', 'name code')
      .populate('logisticId', 'name phone companyLogo gstNumber panNumber')
      .populate({
        path: 'challans',
        populate: [
          { path: 'bookings', model: 'Booking' },
          { path: 'memoDestinationBranch', model: 'Branch', select: 'name code' },
        ],
      })
      .lean()) as any;

    if (!lorryHire) {
      return NextResponse.json({ error: 'Lorry Hire Voucher not found' }, { status: 404 });
    }

    const sessionLogisticName = (session.user as any)?.logisticName || 'Trust Logistic';
    const logisticName = String(lorryHire.logisticId?.name || sessionLogisticName);
    const companyLogoUrl = lorryHire.logisticId?.companyLogo || '';
    const companyInitials =
      logisticName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w: string) => w[0]?.toUpperCase())
        .join('') || 'TL';

    const companyAddress = [
      lorryHire.fromBranch?.address,
      lorryHire.fromBranch?.city,
      lorryHire.fromBranch?.state,
      lorryHire.fromBranch?.pincode,
    ]
      .filter(Boolean)
      .join(', ');
    const companyGstin = lorryHire.logisticId?.gstNumber || lorryHire.fromBranch?.gstNumber || '';
    const companyPhone = lorryHire.logisticId?.phone || lorryHire.fromBranch?.phone || '';

    const voucherNo = String(lorryHire.voucherNo || 'LH-000');
    const dateStr = formatDate(lorryHire.date);
    const fromName = String(lorryHire.fromBranch?.name || 'N/A').toUpperCase();
    const toName = String(lorryHire.toBranch?.name || 'N/A').toUpperCase();
    const truckNoStr = String(lorryHire.truckNo?.vehicleNumber || 'N/A').toUpperCase();
    const rawDriver = String(lorryHire.driver?.name || 'Not Specified');
    const driverNameStr = rawDriver.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = 210;
    const margin = 10;
    const contentWidth = pageWidth - margin * 2; // 190mm

    const BRAND: [number, number, number] = [15, 118, 110];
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
    doc.text('LORRY HIRE VOUCHER', rightTextX, headerY + 6.8, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...SLATE_900);
    doc.text(voucherNo.toUpperCase(), rightTextX, headerY + 13, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...SLATE_600);
    doc.text(`Date: ${dateStr}`, rightTextX, headerY + 18, { align: 'right' });

    // Centered Heading
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...BRAND);
    doc.text('LORRY HIRE', pageWidth / 2, 42, { align: 'center', charSpace: 1.4 });

    // 2-Column Info Grid
    const infoStartY = 49;
    const rowGap = 5.5;
    const leftX = margin + 2;
    const rightColX = margin + 125;

    const drawInfoRow = (x: number, y: number, label: string, value: string, labelW = 24) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...SLATE_600);
      doc.text(label, x, y);
      doc.text(':', x + labelW, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...SLATE_900);
      doc.text(value, x + labelW + 3.5, y);
    };

    drawInfoRow(leftX, infoStartY, 'Voucher No', voucherNo.toUpperCase());
    drawInfoRow(leftX, infoStartY + rowGap, 'Truck No', truckNoStr);
    drawInfoRow(leftX, infoStartY + rowGap * 2, 'Branch', fromName);

    drawInfoRow(rightColX, infoStartY, 'Date', dateStr, 15);
    drawInfoRow(rightColX, infoStartY + rowGap, 'From', fromName, 15);
    drawInfoRow(rightColX, infoStartY + rowGap * 2, 'To', toName, 15);

    // Challans Table
    const challans = lorryHire.challans || [];
    let totalLrs = 0;
    let totalPkgs = 0;
    let totalWeight = 0;
    let totalFreight = 0;
    let totalToPay = 0;
    let totalPaid = 0;
    let totalTbb = 0;

    const rows = challans.map((c: any) => {
      const lrCount = c.bookings?.length || 0;
      const pkgs = c.bookings?.reduce((acc: number, b: any) => acc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0) || b.material?.quantity || 1), 0) || 0;
      const weight = c.bookings?.reduce((acc: number, b: any) => acc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0) || b.material?.weight || 0), 0) || 0;
      const freight = c.bookings?.reduce((acc: number, b: any) => acc + (Number(b.charges?.freightAmount) || Number(b.charges?.totalAmount) || 0), 0) || 0;
      const toPay = c.bookings?.reduce((acc: number, b: any) => acc + (b.paymentCondition === 'to_pay' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0;
      const paid = c.bookings?.reduce((acc: number, b: any) => acc + (b.paymentCondition === 'paid' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0;
      const tbb = c.bookings?.reduce((acc: number, b: any) => acc + (b.paymentCondition === 'tbb' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0;
      const station = String(c.memoDestinationBranch?.name || c.memoDestinationBranch?.code || c.memoDestinationBranch || 'N/A').toUpperCase();

      totalLrs += lrCount;
      totalPkgs += pkgs;
      totalWeight += weight;
      totalFreight += freight;
      totalToPay += toPay;
      totalPaid += paid;
      totalTbb += tbb;

      return [
        `CH-${c.challanNumber || ''}`,
        station,
        String(lrCount),
        String(pkgs),
        `${weight} KG`,
        formatNumber(freight),
        toPay > 0 ? formatNumber(toPay) : '-',
        paid > 0 ? formatNumber(paid) : '-',
        tbb > 0 ? formatNumber(tbb) : '-',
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
        cellPadding: { top: 2, right: 1.5, bottom: 2, left: 1.5 },
        valign: 'middle',
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: SLATE_700,
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      footStyles: {
        fillColor: SLATE_50,
        textColor: SLATE_900,
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      head: [[
        { content: 'CHALLAN NO', styles: { halign: 'left' } },
        { content: 'STATION', styles: { halign: 'left' } },
        { content: 'LRS', styles: { halign: 'center' } },
        { content: 'PKGS', styles: { halign: 'center' } },
        { content: 'WEIGHT', styles: { halign: 'center' } },
        { content: 'FREIGHT', styles: { halign: 'right' } },
        { content: 'TO PAY', styles: { halign: 'right', textColor: [194, 65, 12] } },
        { content: 'PAID', styles: { halign: 'right', textColor: [4, 120, 87] } },
        { content: 'T.B.B', styles: { halign: 'right', textColor: [29, 78, 216] } },
      ]],
      body: rows.length > 0 ? rows : [[{ content: 'No Challans attached to this Lorry Hire.', colSpan: 9, styles: { halign: 'center', textColor: SLATE_500 } }]],
      foot: [[
        { content: `TOTAL CHALLANS: ${challans.length}`, colSpan: 2, styles: { halign: 'left', textColor: SLATE_900 } },
        { content: String(totalLrs), styles: { halign: 'center', textColor: SLATE_900 } },
        { content: String(totalPkgs), styles: { halign: 'center', textColor: BRAND } },
        { content: `${totalWeight} KG`, styles: { halign: 'center', textColor: BRAND } },
        { content: formatNumber(totalFreight), styles: { halign: 'right', textColor: BRAND } },
        { content: formatNumber(totalToPay), styles: { halign: 'right', textColor: [234, 88, 12] } },
        { content: formatNumber(totalPaid), styles: { halign: 'right', textColor: [5, 150, 105] } },
        { content: formatNumber(totalTbb), styles: { halign: 'right', textColor: [37, 99, 235] } },
      ]],
      columnStyles: {
        0: { cellWidth: 24, halign: 'left', fontStyle: 'bold', textColor: BRAND },
        1: { cellWidth: 36, halign: 'left', fontStyle: 'bold', textColor: BRAND },
        2: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
        3: { cellWidth: 16, halign: 'center' },
        4: { cellWidth: 20, halign: 'center' },
        5: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
        6: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: [234, 88, 12] },
        7: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105] },
        8: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: [37, 99, 235] },
      },
    });

    let currentY = ((doc as any).lastAutoTable?.finalY || 90) + 5;
    if (currentY + 68 > 287) {
      doc.addPage();
      currentY = 14;
    }

    // Remarks Strip
    const remarkText = lorryHire.remark && lorryHire.remark.trim() ? lorryHire.remark.trim() : 'No remarks';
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

    // Amount Summary Grid Table (Matching SaaS Print View)
    const totalAmt = Number(lorryHire.totalAmount) || 0;
    const advAmt = Number(lorryHire.advanceAmount) || 0;
    const commAmt = Number(lorryHire.commission) || 0;
    const hamaliAmt = Number(lorryHire.hamali) || 0;
    const tdsAmt = Number(lorryHire.tds) || 0;
    const balAmt = Number(lorryHire.balanceAmount) || 0;
    const balPaidByName = lorryHire.balancePaidBy?.name
      ? String(lorryHire.balancePaidBy.name).toUpperCase()
      : 'NOT SPECIFIED';

    const amountRows: any[] = [
      [
        `Total Amount : ${totalAmt.toFixed(2)}`,
        `Advance Paid : ${advAmt.toFixed(2)}`,
      ],
    ];
    if (commAmt > 0 || hamaliAmt > 0 || tdsAmt > 0) {
      const extraLeft = commAmt > 0 ? `Commission : ${commAmt.toFixed(2)}` : (tdsAmt > 0 ? `TDS : ${tdsAmt.toFixed(2)}` : '');
      const extraRight = hamaliAmt > 0 ? `Hamali : ${hamaliAmt.toFixed(2)}` : '';
      amountRows.push([extraLeft, extraRight]);
    }
    amountRows.push([
      { content: `Balance Amount : ${balAmt.toFixed(2)}`, styles: { fontStyle: 'bold', textColor: SLATE_900 } },
      { content: `Balance Paid By : ${balPaidByName}`, styles: { fontStyle: 'bold', textColor: SLATE_900 } },
    ]);

    autoTable(doc, {
      startY: currentY,
      tableWidth: contentWidth,
      margin: { left: margin, right: margin },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: SLATE_900,
        lineColor: SLATE_300,
        lineWidth: 0.25,
        cellPadding: { top: 2.2, right: 3, bottom: 2.2, left: 3 },
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: SLATE_900,
        fontStyle: 'bold',
        fontSize: 9,
        halign: 'center',
      },
      head: [[{ content: 'AMOUNT SUMMARY', colSpan: 2, styles: { halign: 'center' } }]],
      body: amountRows,
      columnStyles: {
        0: { cellWidth: contentWidth / 2 },
        1: { cellWidth: contentWidth / 2 },
      },
    });

    currentY = ((doc as any).lastAutoTable?.finalY || currentY + 25) + 3.5;

    // Balance In Words Strip
    doc.setFillColor(...SLATE_50);
    doc.setDrawColor(...SLATE_300);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, currentY, contentWidth, 7.5, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_500);
    doc.text('In Words:', margin + 3, currentY + 5);
    doc.setTextColor(...SLATE_900);
    doc.text(amountToWords(balAmt), margin + 20, currentY + 5);

    currentY += 15;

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
    doc.text('PREPARED BY', margin + 95, sigY + 4.5, { align: 'center' });
    doc.setTextColor(...BRAND);
    doc.text(`FOR ${logisticName.toUpperCase()}`, margin + 163, sigY + 4.5, { align: 'center' });

    const pdfArrayBuffer = doc.output('arraybuffer');
    const filename = `${voucherNo.toUpperCase()}.pdf`;

    return new NextResponse(pdfArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('Lorry Hire PDF Error:', error);
    return NextResponse.json({ error: 'Failed to generate Lorry Hire PDF', details: error.message }, { status: 500 });
  }
}
