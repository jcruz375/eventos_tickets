'use client';

import { useRouter } from 'next/navigation';
import { useState, type ReactElement } from 'react';
import { EventForm, type IEventFormValues } from '@/features/organizer/components/EventForm';
import { useCreateEventMutation } from '@/hooks/queries/useCatalogQueries';
import { extractGraphQLErrorMessage } from '@/lib/graphql/client';

export default function NewOrganizerEventPage(): ReactElement {
  const router = useRouter();
  const createEventMutation = useCreateEventMutation();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (values: IEventFormValues): Promise<void> => {
    setErrorMessage(null);
    try {
      const result = await createEventMutation.mutateAsync({
        title: values.title,
        slug: values.slug || undefined,
        description: values.description || null,
        venueName: values.venueName,
        coverImageKey: values.coverImageKey,
        salesOpenAt: values.salesOpenAt,
        startsAt: values.startsAt,
        maxTicketsPerCpf: values.maxTicketsPerCpf,
        transferCutoffHours: values.transferCutoffHours,
        reservationTtlSeconds: values.reservationTtlSeconds,
        maxConcurrentBuyers: values.maxConcurrentBuyers,
      });
      router.push(`/organizer/events/${result.createEvent.id}`);
    } catch (err: unknown) {
      setErrorMessage(extractGraphQLErrorMessage(err, 'Erro ao criar evento.'));
    }
  };

  return (
    <section>
      <h1>Novo Evento</h1>
      <EventForm
        submitLabel="Criar Evento"
        isSubmitting={createEventMutation.isPending}
        errorMessage={errorMessage}
        onSubmit={handleSubmit}
      />
    </section>
  );
}
