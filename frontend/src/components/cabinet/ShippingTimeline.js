/**
 * ShippingTimeline Component — DM Auto road delivery (Europe → RU/BY).
 *
 * Refactored 2026-06: ocean / vessel / port stages removed. Cars are
 * transported by road across the EU, cross the RU/BY border, clear customs
 * (Brest / Smolensk) and are handed over to the client. There is no maritime
 * leg, no container, no IMO vessel — those fields and statuses are gone.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { useLang, getLocale } from '../../i18n';
import { tSeed } from '../../utils/seedI18n';

import {
  Package,
  Truck,
  FileCheck,
  CheckCircle,
  Clock,
  MapPin,
  Calendar,
  AlertCircle,
  Flag,
} from 'lucide-react';

// Status configuration — Europe → RU/BY road delivery only.
// Label is resolved via t(labelKey) at render time. Keys live in i18n/translations.js.
const STATUS_CONFIG = {
  deal_created:      { icon: FileCheck,   labelKey: 'shipStatusDealCreated',     color: 'gray' },
  contract_signed:   { icon: FileCheck,   labelKey: 'shipStatusContractSigned',  color: 'blue' },
  deposit_paid:      { icon: CheckCircle, labelKey: 'shipStatusDepositPaid',     color: 'green' },
  car_purchased:     { icon: CheckCircle, labelKey: 'shipStatusCarPurchased',    color: 'green' },
  eu_transit:        { icon: Truck,       labelKey: 'shipStatusEuTransit',       color: 'yellow' },
  at_border:         { icon: Flag,        labelKey: 'shipStatusAtBorder',        color: 'blue' },
  customs:           { icon: FileCheck,   labelKey: 'shipStatusCustoms',         color: 'orange' },
  ready_for_pickup:  { icon: Package,     labelKey: 'shipStatusReadyForPickup',  color: 'green' },
  delivered:         { icon: CheckCircle, labelKey: 'shipStatusDelivered',       color: 'green' },
  cancelled:         { icon: AlertCircle, labelKey: 'shipStatusCancelled',       color: 'red' },
};

const ORDERED_STATUSES = [
  'deal_created',
  'contract_signed',
  'deposit_paid',
  'car_purchased',
  'eu_transit',
  'at_border',
  'customs',
  'ready_for_pickup',
  'delivered',
];

// Backward-compat: legacy ocean statuses get folded into the new road flow.
// Older shipment documents in Mongo may still carry the old keys; map them
// to the closest equivalent so the timeline still renders correctly.
const LEGACY_STATUS_MAP = {
  lot_paid:            'car_purchased',
  transport_to_port:   'eu_transit',
  at_origin_port:      'eu_transit',
  loaded_on_vessel:    'eu_transit',
  in_transit:          'eu_transit',
  at_destination_port: 'at_border',
  at_port:             'at_border',
  picked_up:           'car_purchased',
  customs_clearance:   'customs',
};

const normalizeStatus = (status) => LEGACY_STATUS_MAP[status] || status;

const getStatusIndex = (status) => {
  return ORDERED_STATUSES.indexOf(normalizeStatus(status));
};

const getColorClasses = (color, isActive, isPast) => {
  if (isPast) {
    return {
      bg: 'bg-green-500',
      border: 'border-green-500',
      text: 'text-green-600',
      line: 'bg-green-500',
    };
  }
  if (isActive) {
    const colors = {
      gray:   { bg: 'bg-gray-500',   border: 'border-gray-500',   text: 'text-gray-600',   line: 'bg-gray-300' },
      blue:   { bg: 'bg-blue-500',   border: 'border-blue-500',   text: 'text-blue-600',   line: 'bg-blue-300' },
      green:  { bg: 'bg-green-500',  border: 'border-green-500',  text: 'text-green-600',  line: 'bg-green-300' },
      yellow: { bg: 'bg-yellow-500', border: 'border-yellow-500', text: 'text-yellow-600', line: 'bg-yellow-300' },
      orange: { bg: 'bg-orange-500', border: 'border-orange-500', text: 'text-orange-600', line: 'bg-orange-300' },
      red:    { bg: 'bg-red-500',    border: 'border-red-500',    text: 'text-red-600',    line: 'bg-red-300' },
    };
    return colors[color] || colors.gray;
  }
  return {
    bg: 'bg-gray-200',
    border: 'border-gray-300',
    text: 'text-gray-400',
    line: 'bg-gray-200',
  };
};

export function ShippingTimeline({ shipment }) {
  const { t } = useLang();
  if (!shipment) return null;

  const currentIndex = getStatusIndex(shipment.currentStatus);
  const originLabel      = shipment.originCountry      || shipment.originCity      || t('shipRouteOriginDefault');      // e.g. "Germany"
  const destinationLabel = shipment.destinationCity    || shipment.destinationCountry || t('shipRouteDestinationDefault'); // e.g. "Minsk / Moscow"

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
        <Truck className="h-5 w-5 text-blue-600" />
        {t('shipTimelineTitle')}
      </h3>

      {/* Main info */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-50 rounded-lg p-3">
          <p className="text-xs text-gray-500 uppercase">VIN</p>
          <p className="font-mono text-sm font-medium">{shipment.vin}</p>
        </div>
        {shipment.carrier && (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500 uppercase">{t('shipCarrierLabel')}</p>
            <p className="text-sm font-medium">{shipment.carrier}</p>
          </div>
        )}
        {shipment.eta && (
          <div className="bg-blue-50 rounded-lg p-3">
            <p className="text-xs text-blue-600 uppercase">{t('shipEtaLabel')}</p>
            <p className="text-sm font-medium text-blue-700">
              {new Date(shipment.eta).toLocaleDateString(getLocale())}
            </p>
          </div>
        )}
      </div>

      {/* Route info — Europe → RU/BY road corridor */}
      <div className="flex items-center gap-4 mb-6 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg">
        <div className="text-center">
          <MapPin className="h-5 w-5 text-blue-600 mx-auto" />
          <p className="text-xs text-gray-500 mt-1">{t('shipRouteFromLabel')}</p>
          <p className="font-medium text-sm">{originLabel}</p>
        </div>
        <div className="flex-1 border-t-2 border-dashed border-gray-300 relative">
          <Truck className="absolute left-1/2 -translate-x-1/2 -top-3 h-6 w-6 text-blue-500 bg-white" />
        </div>
        <div className="text-center">
          <MapPin className="h-5 w-5 text-green-600 mx-auto" />
          <p className="text-xs text-gray-500 mt-1">{t('shipRouteToLabel')}</p>
          <p className="font-medium text-sm">{destinationLabel}</p>
        </div>
      </div>

      {/* Timeline */}
      <div className="relative">
        {ORDERED_STATUSES.map((status, index) => {
          const config = STATUS_CONFIG[status];
          const isPast = index < currentIndex;
          const isActive = index === currentIndex;
          const isFuture = index > currentIndex;
          const colors = getColorClasses(config.color, isActive, isPast);
          const Icon = config.icon;

          return (
            <motion.div
              key={status}
              className="flex items-start mb-4 last:mb-0"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <div className="flex flex-col items-center mr-4">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${colors.bg} ${
                    isFuture ? 'opacity-50' : ''
                  }`}
                >
                  <Icon className="h-4 w-4 text-white" />
                </div>
                {index < ORDERED_STATUSES.length - 1 && (
                  <div className={`w-0.5 h-8 ${isPast ? 'bg-green-500' : 'bg-gray-200'}`} />
                )}
              </div>
              <div className={`flex-1 ${isFuture ? 'opacity-50' : ''}`}>
                <p className={`font-medium text-sm ${isActive ? colors.text : 'text-gray-700'}`}>
                  {t(config.labelKey)}
                </p>
                {isActive && shipment.currentLocation && (
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                    <MapPin className="h-3 w-3" />
                    {shipment.currentLocation}
                  </p>
                )}
              </div>
              {isPast && (
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
              )}
              {isActive && (
                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                  {t('shipStageActive')}
                </span>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function ShipmentEventsList({ events }) {
  const { t, lang } = useLang();
  if (!events || events.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5 text-gray-600" />
          {t('shipEventsTitle')}
        </h3>
        <p className="text-gray-500 text-center py-8">{t('shipEventsEmpty')}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Clock className="h-5 w-5 text-gray-600" />
        {t('shipEventsTitle')}
      </h3>
      <div className="space-y-4">
        {events.map((event, index) => (
          <motion.div
            key={event.id || index}
            className="flex gap-4 p-3 bg-gray-50 rounded-lg"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-900">{tSeed(event.title, lang)}</p>
              {event.description && (
                <p className="text-sm text-gray-600 mt-1">{tSeed(event.description, lang)}</p>
              )}
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                {event.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {tSeed(event.location, lang)}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(event.eventDate).toLocaleDateString(getLocale(), {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default ShippingTimeline;
