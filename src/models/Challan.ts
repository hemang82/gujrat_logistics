import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IChallan extends Document {
  logisticId?: mongoose.Types.ObjectId;
  challanNumber: string;
  branch: mongoose.Types.ObjectId | any;
  challanDate: Date;
  allBranchwise: 'All' | 'Branchwise';
  bookingCrossing: 'Booking' | 'Crossing';
  selectiveDefault: 'Selective' | 'Default';
  lrToBranch?: mongoose.Types.ObjectId | any;
  bookings: mongoose.Types.ObjectId[];
  truckNo?: mongoose.Types.ObjectId | any;
  agent?: string;
  memoDestinationBranch?: mongoose.Types.ObjectId | any;
  driverName?: mongoose.Types.ObjectId | any;
  truckFreight: number;
  advanceAmount: number;
  commission: number;
  remark?: string;
  isDeleted: boolean;
  status: 'pending' | 'in_transit' | 'delivered';
  inTransitAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
  cewbNo?: string;
  cewbUrl?: string;
  dispatchLocation?: {
    lat: number;
    lng: number;
    capturedAt?: Date;
  };
  receiveMethod?: 'qr' | 'manual';
  receivedAt?: Date;
  receivedByName?: string;
  receiveLocation?: {
    lat: number;
    lng: number;
    accuracy?: number;
    capturedAt?: Date;
  };
}

const ChallanSchema = new Schema<IChallan>(
  {
    logisticId: { type: Schema.Types.ObjectId, ref: 'User' },
    challanNumber: { type: String, required: true },
    branch: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
    challanDate: { type: Date, default: Date.now },
    allBranchwise: { type: String, enum: ['All', 'Branchwise'], default: 'All' },
    bookingCrossing: { type: String, enum: ['Booking', 'Crossing'], default: 'Booking' },
    selectiveDefault: { type: String, enum: ['Selective', 'Default'], default: 'Selective' },
    lrToBranch: { type: Schema.Types.ObjectId, ref: 'Branch' },
    bookings: [{ type: Schema.Types.ObjectId, ref: 'Booking' }],
    truckNo: { type: Schema.Types.ObjectId, ref: 'Vehicle' },
    agent: { type: String },
    memoDestinationBranch: { type: Schema.Types.ObjectId, ref: 'Branch' },
    driverName: { type: Schema.Types.ObjectId, ref: 'Driver' },
    truckFreight: { type: Number, default: 0 },
    advanceAmount: { type: Number, default: 0 },
    commission: { type: Number, default: 0 },
    remark: { type: String },
    isDeleted: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'in_transit', 'delivered'], default: 'pending' },
    inTransitAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    cewbNo: { type: String },
    cewbUrl: { type: String },
    dispatchLocation: {
      lat: { type: Number },
      lng: { type: Number },
      capturedAt: { type: Date },
    },
    receiveMethod: { type: String, enum: ['qr', 'manual'] },
    receivedAt: { type: Date },
    receivedByName: { type: String },
    receiveLocation: {
      lat: { type: Number },
      lng: { type: Number },
      accuracy: { type: Number },
      capturedAt: { type: Date },
    },
  },
  { timestamps: true }
);

// High-Performance Production Indexing (Multi-Tenant & High Traffic Optimized)
ChallanSchema.index({ logisticId: 1, branch: 1, challanNumber: 1 });
ChallanSchema.index({ logisticId: 1, isDeleted: 1, createdAt: -1 });
ChallanSchema.index({ challanNumber: 1, isDeleted: 1 });
ChallanSchema.index({ bookings: 1 });
ChallanSchema.index({ truckNo: 1 });
ChallanSchema.index({ driverName: 1 });
ChallanSchema.index({ challanDate: -1 });

if (mongoose.models.Challan) {
  delete mongoose.models.Challan;
}
const Challan: Model<IChallan> = mongoose.model<IChallan>('Challan', ChallanSchema);
export default Challan;
