import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import { energyHelperApi } from './client'
import type { ReservationRequest, ReservationsFilter } from './types'

export const energyHelperKeys = {
  all: ['energy-helper'] as const,
  energyMix: () => [...energyHelperKeys.all, 'energy-mix'] as const,
  optimalWindow: (hours: number) =>
    [...energyHelperKeys.all, 'optimal-window', hours] as const,
  chargers: () => [...energyHelperKeys.all, 'chargers'] as const,
  reservationsAll: () => [...energyHelperKeys.all, 'reservations'] as const,
  reservations: (filters?: ReservationsFilter) =>
    [
      ...energyHelperKeys.reservationsAll(),
      {
        chargerId: filters?.chargerId ?? null,
        from: filters?.from ?? null,
        to: filters?.to ?? null,
      },
    ] as const,
}

export const energyMixQueryOptions = () =>
  queryOptions({
    queryKey: energyHelperKeys.energyMix(),
    queryFn: ({ signal }) => energyHelperApi.getEnergyMix({ signal }),
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
  })

export const optimalWindowQueryOptions = (hours: number) =>
  queryOptions({
    queryKey: energyHelperKeys.optimalWindow(hours),
    queryFn: ({ signal }) => energyHelperApi.getOptimalWindow(hours, { signal }),
    placeholderData: (previousData) => previousData,
    staleTime: 2 * 60_000,
    gcTime: 10 * 60_000,
  })

export const chargersQueryOptions = () =>
  queryOptions({
    queryKey: energyHelperKeys.chargers(),
    queryFn: ({ signal }) => energyHelperApi.getChargers({ signal }),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
  })

export const reservationsQueryOptions = (filters?: ReservationsFilter) =>
  queryOptions({
    queryKey: energyHelperKeys.reservations(filters),
    queryFn: ({ signal }) => energyHelperApi.getReservations(filters, { signal }),
    placeholderData: (previousData) => previousData,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  })

export function useCreateReservationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: ReservationRequest) =>
      energyHelperApi.createReservation(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: energyHelperKeys.reservationsAll(),
      })
    },
  })
}

export function useCancelReservationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (reservationId: number) =>
      energyHelperApi.cancelReservation(reservationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: energyHelperKeys.reservationsAll(),
      })
    },
  })
}
