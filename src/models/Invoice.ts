import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IInvoicePayment {
  amount: number;
  paidAt: Date;
  mode?: string;
  note?: string;
  recordedBy?: mongoose.Types.ObjectId;
  recordedByName?: string;
}

export interface IInvoice extends Document {
  logisticId?: mongoose.Types.ObjectId;
  invoiceNumber: string;
  client?: mongoose.Types.ObjectId;
  clientName: string;
  clientAddress?: string;
  clientPhone?: string;
  clientGst?: string;
  bookings: mongoose.Types.ObjectId[];
  totalFreight: number;
  totalHamali: number;
  totalSurcharge: number;
  totalGst: number;
  grandTotal: number;
  amountPaid: number;
  paymentHistory?: IInvoicePayment[];
  status: 'unpaid' | 'partial' | 'paid';
  invoiceDate: Date;
  dueDate: Date;
  isDeleted: boolean;
  mergedInvoiceNumbers?: string[];
  createdBy?: mongoose.Types.ObjectId;
}

const InvoicePaymentSchema = new Schema<IInvoicePayment>(
  {
    amount: { type: Number, required: true },
    paidAt: { type: Date, default: Date.now },
    mode: { type: String, default: 'Cash' },
    note: { type: String, default: '' },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    recordedByName: { type: String, default: '' },
  },
  { _id: true }
);

const InvoiceSchema = new Schema<IInvoice>(
  {
    logisticId: { type: Schema.Types.ObjectId, ref: 'User' },
    invoiceNumber: { type: String, required: true, unique: true },
    client: { type: Schema.Types.ObjectId, ref: 'Client' },
    clientName: { type: String, required: true },
    clientAddress: { type: String },
    clientPhone: { type: String },
    clientGst: { type: String },
    bookings: [{ type: Schema.Types.ObjectId, ref: 'Booking' }],
    totalFreight: { type: Number, default: 0 },
    totalHamali: { type: Number, default: 0 },
    totalSurcharge: { type: Number, default: 0 },
    totalGst: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    amountPaid: { type: Number, default: 0 },
    paymentHistory: { type: [InvoicePaymentSchema], default: [] },
    status: {
      type: String,
      enum: ['unpaid', 'partial', 'paid'],
      default: 'unpaid',
    },
    invoiceDate: { type: Date, default: Date.now },
    dueDate: { type: Date },
    isDeleted: { type: Boolean, default: false },
    mergedInvoiceNumbers: { type: [String], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const Invoice: Model<IInvoice> = mongoose.models.Invoice || mongoose.model<IInvoice>('Invoice', InvoiceSchema);
export default Invoice;
