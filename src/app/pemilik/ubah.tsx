import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';

import { Button, Stepper } from '@/components/controls';
import { Shelf } from '@/components/evening-parts';
import { Block, Row } from '@/components/layout';
import { Nota } from '@/components/nota';
import { Choices } from '@/components/choices';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import { OFFER_TYPES, type OfferType } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

export default function EditProposal() {
  const evening = useEvening();
  const router = useRouter();
  const wide = useWide();
  const { proposal, rules } = evening.s;
  const [type, setType] = useState<OfferType>(proposal?.type ?? 'pack');
  const [discount, setDiscount] = useState(proposal?.discount || rules.maxDiscount - 5);
  const [units, setUnits] = useState(proposal?.units ?? 1);
  if (!proposal) return <Redirect href="/pemilik" />;

  const plan = evening.plan(type, discount, units);
  const problem = evening.problemWith(plan);
  const preview = !problem && <Nota plan={plan} number={proposal.id} time={evening.now} />;

  return (
    <Shell
      role="pemilik"
      face="pak"
      say="Boleh. Maunya bagaimana?"
      compact
      side={<>{preview}<Shelf /></>}
      actions={
        <>
          <Button
            label="Simpan usulan"
            onPress={() => evening.editProposal(type, discount, units) && router.replace('/pemilik')}
            style={{ flexGrow: 1, maxWidth: 400 }}
          />
          <Button kind="quiet" label="Batal" onPress={() => router.replace('/pemilik')} />
        </>
      }
    >
      <Block title="Jenis penawaran">
        <Choices label="Jenis penawaran" options={OFFER_TYPES} selected={type} onSelect={setType} />
        {type !== 'donate' && (
          <Row label="Diskon">
            <Stepper
              name="diskon"
              value={`${discount}%`}
              onChange={(d) => setDiscount((n) => Math.max(5, Math.min(70, n + d * 5)))}
            />
          </Row>
        )}
        <Row label="Jumlah roti">
          <Stepper
            name="jumlah roti"
            value={units}
            onChange={(d) => setUnits((n) => Math.max(1, Math.min(evening.maxUnits, n + d)))}
          />
        </Row>
        {!!problem && <T kind="strong" color={colors.redDark} role="alert">{problem}</T>}
      </Block>
      {!wide && preview}
    </Shell>
  );
}
