import React, { useMemo, useState } from 'react';
import {
  Car,
  Bike,
  Bus,
  TrainFront,
  Footprints,
  Utensils,
  Zap,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import type {
  ActivityCategory,
  ActivityEntry,
  CarFuelType,
  FoodType,
  GridProfile,
  NonVegSubtype,
  TransportMode,
  UserSettings,
} from '../types/ecotrack';
import {
  CAR_FUEL_FACTORS_KG_PER_KM,
  ELECTRICITY_FACTORS_KG_PER_KWH,
  FOOD_FACTORS_KG_PER_MEAL,
  FOOD_LABELS,
  GRID_PROFILE_LABELS,
  NON_VEG_SUBTYPE_FACTORS,
  TRANSPORT_FACTORS_KG_PER_KM,
  TRANSPORT_LABELS,
  calculateElectricityEmission,
  calculateFoodEmission,
  calculateTransportEmission,
  getLocalDateString,
  milesToKm,
  validatePositiveNumber,
} from '../utils/carbon';

interface TrackActivityViewProps {
  settings: UserSettings;
  onAddActivity: (entry: Omit<ActivityEntry, 'id' | 'createdAt' | 'isDemo'>) => Promise<void>;
  onViewDashboard: () => void;
}

const TRANSPORT_OPTIONS: Array<{
  mode: TransportMode;
  icon: React.ComponentType<{ className?: string }>;
  note: string;
}> = [
  { mode: 'car', icon: Car, note: 'Petrol / Hybrid / EV' },
  { mode: 'bus', icon: Bus, note: `${TRANSPORT_FACTORS_KG_PER_KM.bus} kg/km` },
  { mode: 'train', icon: TrainFront, note: `${TRANSPORT_FACTORS_KG_PER_KM.train} kg/km` },
  { mode: 'bike', icon: Bike, note: '0.000 kg/km' },
  { mode: 'walking', icon: Footprints, note: '0.000 kg/km' },
];

export function TrackActivityView({
  settings,
  onAddActivity,
  onViewDashboard,
}: TrackActivityViewProps) {
  const [category, setCategory] = useState<ActivityCategory>('transportation');
  const [date, setDate] = useState<string>(getLocalDateString());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Transportation fields
  const [transportMode, setTransportMode] = useState<TransportMode>('car');
  const [carFuelType, setCarFuelType] = useState<CarFuelType>(settings.defaultCarFuel);
  const [distanceRaw, setDistanceRaw] = useState('15');

  // Food fields
  const [foodType, setFoodType] = useState<FoodType>('vegetarian');
  const [nonVegSubtype, setNonVegSubtype] = useState<NonVegSubtype>('poultry-fish');
  const [servingsRaw, setServingsRaw] = useState('1');

  // Electricity fields
  const [kwhRaw, setKwhRaw] = useState('10');
  const [gridProfile, setGridProfile] = useState<GridProfile>(settings.gridProfile);
  const [splitHousehold, setSplitHousehold] = useState(true);

  const previewKg = useMemo(() => {
    if (category === 'transportation') {
      const num = Number(distanceRaw);
      if (!Number.isFinite(num) || num <= 0) return 0;
      const km = settings.distanceUnit === 'mi' ? milesToKm(num) : num;
      return calculateTransportEmission(transportMode, km, carFuelType);
    }
    if (category === 'food') {
      const num = Number(servingsRaw);
      if (!Number.isFinite(num) || num <= 0) return 0;
      return calculateFoodEmission(foodType, num, nonVegSubtype);
    }
    const num = Number(kwhRaw);
    if (!Number.isFinite(num) || num <= 0) return 0;
    const share = splitHousehold ? settings.householdSize : 1;
    return calculateElectricityEmission(num, gridProfile, share);
  }, [
    category,
    distanceRaw,
    settings.distanceUnit,
    settings.householdSize,
    transportMode,
    carFuelType,
    servingsRaw,
    foodType,
    nonVegSubtype,
    kwhRaw,
    gridProfile,
    splitHousehold,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    if (!date) {
      setError('Please select a valid date.');
      return;
    }

    let draft: Omit<ActivityEntry, 'id' | 'createdAt' | 'isDemo'>;

    if (category === 'transportation') {
      const validationError = validatePositiveNumber(distanceRaw, 0.1, 5000);
      if (validationError) {
        setError(validationError);
        return;
      }
      const rawDist = Number(distanceRaw);
      const km = Math.round((settings.distanceUnit === 'mi' ? milesToKm(rawDist) : rawDist) * 100) / 100;
      const co2Kg = calculateTransportEmission(transportMode, km, carFuelType);
      const fuelSuffix =
        transportMode === 'car'
          ? ` (${carFuelType.charAt(0).toUpperCase() + carFuelType.slice(1)})`
          : '';
      const label = `${TRANSPORT_LABELS[transportMode]} trip${fuelSuffix}`;
      draft = {
        date,
        category: 'transportation',
        label,
        quantity: km,
        unit: 'km',
        co2Kg,
        notes: notes.trim() || undefined,
        meta: {
          transportMode,
          ...(transportMode === 'car' ? { carFuelType } : {}),
        },
      };
    } else if (category === 'food') {
      const validationError = validatePositiveNumber(servingsRaw, 0.5, 50);
      if (validationError) {
        setError(validationError);
        return;
      }
      const servings = Number(servingsRaw);
      const co2Kg = calculateFoodEmission(foodType, servings, nonVegSubtype);
      const subtypeLabel =
        foodType === 'non-vegetarian'
          ? nonVegSubtype === 'beef-heavy'
            ? ' (Beef-heavy)'
            : ' (Poultry/Fish)'
          : '';
      const label = `${FOOD_LABELS[foodType]} meal${servings === 1 ? '' : 's'}${subtypeLabel}`;
      draft = {
        date,
        category: 'food',
        label,
        quantity: servings,
        unit: 'meals',
        co2Kg,
        notes: notes.trim() || undefined,
        meta: {
          foodType,
          ...(foodType === 'non-vegetarian' ? { nonVegSubtype } : {}),
        },
      };
    } else {
      const validationError = validatePositiveNumber(kwhRaw, 0.1, 2000);
      if (validationError) {
        setError(validationError);
        return;
      }
      const kwh = Number(kwhRaw);
      const share = splitHousehold ? settings.householdSize : 1;
      const co2Kg = calculateElectricityEmission(kwh, gridProfile, share);
      draft = {
        date,
        category: 'electricity',
        label: 'Household electricity',
        quantity: kwh,
        unit: 'kWh',
        co2Kg,
        notes:
          notes.trim() ||
          (splitHousehold && settings.householdSize > 1
            ? `Shared across ${settings.householdSize} people`
            : undefined),
        meta: { gridProfile },
      };
    }

    setSaving(true);
    try {
      await onAddActivity(draft);
      setNotes('');
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Unable to save activity to Cloud Firestore.';
      try {
        const parsed = JSON.parse(msg) as { error?: string };
        if (parsed?.error) msg = parsed.error;
      } catch {
        // leave plain message
      }
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="lg:col-span-2 bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-7 space-y-6"
      >
        <div>
          <h2 className="font-display font-semibold text-[19px] text-[#102018] dark:text-[#EDF4EF]">
            Log a new activity
          </h2>
          <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092]">
            Choose a category below. Emissions calculate in real time and save to Cloud Firestore.
          </p>
        </div>

        {/* Category Selector Cards */}
        <div
          role="tablist"
          aria-label="Activity category"
          className="grid grid-cols-3 gap-2.5"
        >
          {(
            [
              { id: 'transportation', label: 'Transportation', icon: Car },
              { id: 'food', label: 'Food', icon: Utensils },
              { id: 'electricity', label: 'Electricity', icon: Zap },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setCategory(tab.id);
                  setError(null);
                }}
                className={`flex flex-col sm:flex-row items-center justify-center gap-2 px-3 py-3 rounded-xl border text-[13px] font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#123D2A] border-[#123D2A] text-white'
                    : 'bg-[#F7F9F6] dark:bg-[#0D1813] border-[#E2E8E0] dark:border-[#23372B] text-[#4A5D51] dark:text-[#A4B8AA] hover:border-[#BFD3C4] dark:hover:border-[#345440]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C6F36B]' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Transportation */}
        {category === 'transportation' && (
          <div className="space-y-5">
            <div>
              <span className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-2">
                Mode of transport
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {TRANSPORT_OPTIONS.map(({ mode, icon: Icon, note }) => {
                  const selected = transportMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setTransportMode(mode)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-[#123D2A] dark:border-[#C6F36B] bg-[#EEF7F0] dark:bg-[#173123] text-[#123D2A] dark:text-[#C6F36B]'
                          : 'border-[#E2E8E0] dark:border-[#23372B] bg-white dark:bg-[#0E1913] text-[#4A5D51] dark:text-[#A4B8AA] hover:border-[#C2D4C6] dark:hover:border-[#32513F]'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-2" />
                      <div className="text-[13px] font-semibold leading-tight text-[#102018] dark:text-[#EDF4EF]">
                        {TRANSPORT_LABELS[mode]}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#66776B] dark:text-[#8CA092] leading-tight">
                        {note}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {transportMode === 'car' && (
                <div>
                  <label htmlFor="car-fuel" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                    Fuel / drivetrain
                  </label>
                  <select
                    id="car-fuel"
                    value={carFuelType}
                    onChange={(e) => setCarFuelType(e.target.value as CarFuelType)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35 focus:border-[#123D2A] dark:focus:border-[#C6F36B]"
                  >
                    <option value="petrol">Petrol ({CAR_FUEL_FACTORS_KG_PER_KM.petrol} kg/km)</option>
                    <option value="hybrid">Hybrid ({CAR_FUEL_FACTORS_KG_PER_KM.hybrid} kg/km)</option>
                    <option value="electric">Electric ({CAR_FUEL_FACTORS_KG_PER_KM.electric} kg/km)</option>
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="transport-distance" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                  Distance ({settings.distanceUnit})
                </label>
                <input
                  id="transport-distance"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={distanceRaw}
                  onChange={(e) => setDistanceRaw(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] font-mono tabular-nums text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35 focus:border-[#123D2A] dark:focus:border-[#C6F36B]"
                  placeholder="e.g. 15"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {['5', '10', '20', '50'].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDistanceRaw(val)}
                      className="px-2.5 py-1 rounded-lg bg-[#F0F4F0] dark:bg-[#182B21] hover:bg-[#E1EAE2] dark:hover:bg-[#223B2D] text-[12px] font-mono tabular-nums text-[#364A3E] dark:text-[#C5D8CB] transition-colors"
                    >
                      {val} {settings.distanceUnit}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Food */}
        {category === 'food' && (
          <div className="space-y-5">
            <div>
              <span className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-2">
                Meal type
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['vegetarian', 'non-vegetarian', 'other'] as FoodType[]).map((ft) => {
                  const selected = foodType === ft;
                  const factorLabel =
                    ft === 'non-vegetarian'
                      ? `${NON_VEG_SUBTYPE_FACTORS['poultry-fish']}–${NON_VEG_SUBTYPE_FACTORS['beef-heavy']} kg/meal`
                      : `${FOOD_FACTORS_KG_PER_MEAL[ft].toFixed(2)} kg/meal`;
                  return (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => setFoodType(ft)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-[#123D2A] dark:border-[#C6F36B] bg-[#EEF7F0] dark:bg-[#173123]'
                          : 'border-[#E2E8E0] dark:border-[#23372B] bg-white dark:bg-[#0E1913] hover:border-[#C2D4C6] dark:hover:border-[#32513F]'
                      }`}
                    >
                      <div className="text-[14px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                        {FOOD_LABELS[ft]}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#66776B] dark:text-[#8CA092]">
                        {factorLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {foodType === 'non-vegetarian' && (
                <div>
                  <label htmlFor="nonveg-subtype" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                    Protein source
                  </label>
                  <select
                    id="nonveg-subtype"
                    value={nonVegSubtype}
                    onChange={(e) => setNonVegSubtype(e.target.value as NonVegSubtype)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35 focus:border-[#123D2A] dark:focus:border-[#C6F36B]"
                  >
                    <option value="poultry-fish">
                      Poultry / Fish ({NON_VEG_SUBTYPE_FACTORS['poultry-fish']} kg/meal)
                    </option>
                    <option value="beef-heavy">
                      Beef / Lamb heavy ({NON_VEG_SUBTYPE_FACTORS['beef-heavy']} kg/meal)
                    </option>
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="food-servings" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                  Number of meals / servings
                </label>
                <input
                  id="food-servings"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={servingsRaw}
                  onChange={(e) => setServingsRaw(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] font-mono tabular-nums text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35 focus:border-[#123D2A] dark:focus:border-[#C6F36B]"
                  placeholder="e.g. 2"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {['1', '2', '3'].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setServingsRaw(val)}
                      className="px-2.5 py-1 rounded-lg bg-[#F0F4F0] dark:bg-[#182B21] hover:bg-[#E1EAE2] dark:hover:bg-[#223B2D] text-[12px] font-mono tabular-nums text-[#364A3E] dark:text-[#C5D8CB] transition-colors"
                    >
                      {val} {val === '1' ? 'meal' : 'meals'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Electricity */}
        {category === 'electricity' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="electricity-kwh" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                  Electricity consumed (kWh)
                </label>
                <input
                  id="electricity-kwh"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={kwhRaw}
                  onChange={(e) => setKwhRaw(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] font-mono tabular-nums text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35 focus:border-[#123D2A] dark:focus:border-[#C6F36B]"
                  placeholder="e.g. 12.5"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {['5', '10', '20', '35'].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setKwhRaw(val)}
                      className="px-2.5 py-1 rounded-lg bg-[#F0F4F0] dark:bg-[#182B21] hover:bg-[#E1EAE2] dark:hover:bg-[#223B2D] text-[12px] font-mono tabular-nums text-[#364A3E] dark:text-[#C5D8CB] transition-colors"
                    >
                      {val} kWh
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="grid-profile" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                  Grid carbon intensity
                </label>
                <select
                  id="grid-profile"
                  value={gridProfile}
                  onChange={(e) => setGridProfile(e.target.value as GridProfile)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35 focus:border-[#123D2A] dark:focus:border-[#C6F36B]"
                >
                  {(Object.keys(GRID_PROFILE_LABELS) as GridProfile[]).map((gp) => (
                    <option key={gp} value={gp}>
                      {GRID_PROFILE_LABELS[gp]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {settings.householdSize > 1 && (
              <label className="inline-flex items-center gap-2.5 text-[13px] text-[#4A5D51] dark:text-[#A4B8AA] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={splitHousehold}
                  onChange={(e) => setSplitHousehold(e.target.checked)}
                  className="w-4 h-4 rounded border-[#CBD6CE] text-[#123D2A] accent-[#123D2A] focus:ring-[#4CAF70]"
                />
                <span>
                  Divide total usage by household size ({settings.householdSize} people)
                </span>
              </label>
            )}
          </div>
        )}

        {/* Date & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E8EEE9] dark:border-[#1E3126]">
          <div>
            <label htmlFor="activity-date" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
              Activity date
            </label>
            <input
              id="activity-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35 focus:border-[#123D2A] dark:focus:border-[#C6F36B]"
            />
          </div>
          <div>
            <label htmlFor="activity-notes" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
              Notes (optional)
            </label>
            <input
              id="activity-notes"
              type="text"
              maxLength={120}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Morning office commute"
              className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF] placeholder:text-[#8A9B90] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35 focus:border-[#123D2A] dark:focus:border-[#C6F36B]"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl bg-[#FEF2F2] dark:bg-[#2A1414] border border-[#FECACA] dark:border-[#7F1D1D] text-[13px] text-[#B91C1C] dark:text-[#FCA5A5]"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onViewDashboard}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#55685C] dark:text-[#A4B8AA] hover:text-[#102018] dark:hover:text-white"
          >
            <span>Back to Overview</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[14px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? 'Saving...' : 'Save activity'}</span>
          </button>
        </div>
      </form>

      {/* Dark Forest Live Estimate Panel */}
      <aside className="rounded-2xl bg-[#123D2A] text-white p-6 space-y-5 sticky top-24">
        <div>
          <div className="text-[12px] font-medium text-[#C9DFD0]">Live emission estimate</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              data-testid="live-co2-preview"
              className="font-mono text-[44px] font-semibold tracking-tight text-[#C6F36B] tabular-nums leading-none"
            >
              {previewKg.toFixed(2)}
            </span>
            <span className="text-[15px] text-white/80">kg CO₂e</span>
          </div>
          <p className="mt-3 text-[13px] text-white/80 leading-relaxed">
            {previewKg === 0
              ? 'Zero direct emissions logged for this entry.'
              : `Equivalent to roughly ${(previewKg / 0.192).toFixed(1)} km driven in an average petrol car.`}
          </p>
        </div>

        <div className="pt-4 border-t border-white/15 space-y-2.5 text-[13px]">
          <div className="font-semibold text-white">Reference factors</div>
          <div className="flex justify-between text-white/80">
            <span>Petrol car</span>
            <span className="font-mono tabular-nums text-[#C6F36B]">
              {CAR_FUEL_FACTORS_KG_PER_KM.petrol} kg/km
            </span>
          </div>
          <div className="flex justify-between text-white/80">
            <span>Train / Bus</span>
            <span className="font-mono tabular-nums text-white">
              {TRANSPORT_FACTORS_KG_PER_KM.train} / {TRANSPORT_FACTORS_KG_PER_KM.bus} kg/km
            </span>
          </div>
          <div className="flex justify-between text-white/80">
            <span>Vegetarian / Beef</span>
            <span className="font-mono tabular-nums text-white">
              {FOOD_FACTORS_KG_PER_MEAL.vegetarian.toFixed(1)} /{' '}
              {NON_VEG_SUBTYPE_FACTORS['beef-heavy'].toFixed(1)} kg
            </span>
          </div>
          <div className="flex justify-between text-white/80">
            <span>Grid ({gridProfile})</span>
            <span className="font-mono tabular-nums text-white">
              {ELECTRICITY_FACTORS_KG_PER_KWH[gridProfile]} kg/kWh
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
