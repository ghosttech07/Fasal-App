'use client';

import { ArrowRight, Check, CircleHelp, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CropArt } from '@/components/crop-art';
import { FormError } from '@/components/form-error';
import { StepBoard } from '@/components/step-board';
import { get, messageFor } from '@/lib/client';
import { day, en } from '@/lib/format';
import { byCrop, seasonName, type Plot, type Season } from '@/lib/quote';
import { useT } from '@/i18n/client';
import type { Key } from '@/i18n';

type Crop = { code: string; namesI18n: unknown };

/** Photos from the design; crops without one keep their drawing. */
const PHOTO: Record<string, string> = {
  GRAM: '/crops/gram.jpg',
  WHEAT: '/crops/wheat.jpg',
  JOWAR: '/crops/jowar.jpg',
};

export default function CropPage() {
  const router = useRouter();
  const { t, lang } = useT();
  const cropName = (c: Crop) => {
    const k = `crop.${c.code}` as Key;
    const s = t(k);
    return s === k ? en(c.namesI18n) : s;
  };
  const [crops, setCrops] = useState<Crop[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [plot, setPlot] = useState<Plot | null>(null);
  const [village, setVillage] = useState<string | null>(null);
  const [crop, setCrop] = useState<string | null>(null);
  const [season, setSeason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      get<Crop[]>('/api/fs/catalog/crops'),
      get<Season[]>('/api/fs/catalog/seasons'),
      get<Plot[]>('/api/fs/me/plots'),
      get<{ village: string | null }>('/api/fs/me'),
    ])
      .then(([c, s, p, me]) => {
        setVillage(me.village);
        setCrops([...c].sort((a, b) => byCrop(a.code, b.code)));
        setSeasons(s);
        setSeason(s[0]?.code ?? null);
        setPlot(p[0] ?? null);
      })
      .catch((e) => setError(messageFor(e, t)));
  }, []);

  const picked = seasons.find((s) => s.code === season);
  const open = picked?.crops;
  // Only crops with a cover open in the chosen season (all crops if the API did not say).
  const shown = open ? crops.filter((c) => open.includes(c.code)) : crops;
  const name = crops.find((c) => c.code === crop);
  return (
    <main className="screen">
      <StepBoard
        back={{ href: '/', label: t('c.home') }}
        step={1}
        stepName={t('c.crop')}
        title={t('crop.title')}
      />
      <div className="work">
        {plot ? (
          <p className="note" style={{ margin: 0 }}>
            <MapPin size={22} aria-hidden="true" />
            <span>
              {t('acc.field', { n: 1 })}
              {plot.areaAcres ? ` · ${plot.areaAcres.toFixed(1)} ${t('field.acres')}` : ''}
              {village ? ` · ${village}` : ''}
              <small>{t('crop.forField')}</small>
            </span>
          </p>
        ) : null}
        <div className="crops" role="group" aria-label="Crop">
          {shown.map((c) => (
            <button
              key={c.code}
              type="button"
              className="crop"
              aria-pressed={crop === c.code}
              onClick={() => setCrop(c.code)}
            >
              {crop === c.code ? (
                <span className="ok">
                  <Check size={16} aria-hidden="true" />
                </span>
              ) : null}
              {PHOTO[c.code] ? (
                // eslint-disable-next-line @next/next/no-img-element -- already sized, 14 KB
                <img className="pic" src={PHOTO[c.code]} alt="" />
              ) : (
                <span className="pic">
                  <CropArt code={c.code} />
                </span>
              )}
              {cropName(c)}
              {crop === c.code ? <small>{t('crop.selected')}</small> : null}
            </button>
          ))}
          <Link className="crop other" href="/help">
            <CircleHelp size={26} aria-hidden="true" />
            {t('crop.notListed')}
            <small>{t('crop.talk')}</small>
          </Link>
        </div>
        <div>
          <span className="label" id="season-label">
            {t('crop.season')}
          </span>
          <div className="chips" role="group" aria-labelledby="season-label">
            {seasons.map((s) => (
              <button
                key={s.code}
                type="button"
                className="chip"
                aria-pressed={season === s.code}
                onClick={() => {
                  setSeason(s.code);
                  if (crop && s.crops && !s.crops.includes(crop)) setCrop(null);
                }}
              >
                {season === s.code ? <Check size={16} aria-hidden="true" /> : null}
                {seasonName(s.namesI18n, lang)}
              </button>
            ))}
          </div>
          {picked?.cutoff ? (
            <p className="small" style={{ marginTop: 10 }}>
              {picked.sowing
                ? `${t('crop.sowing', {
                    from: day(picked.sowing.from, false, lang),
                    to: day(picked.sowing.to, true, lang),
                  })} · `
                : ''}
              {t('crop.till', { date: day(picked.cutoff, true, lang) })}
            </p>
          ) : null}
        </div>
        {error ? <FormError>{error}</FormError> : null}
      </div>
      <div className="action">
        <button
          className="btn"
          type="button"
          disabled={!crop || !season || !plot}
          onClick={() =>
            router.push(`/cover/choose?crop=${crop}&season=${season}&plot=${plot!.id}`)
          }
        >
          {name
            ? t('crop.see', { crop: cropName(name).replace(/ \(.*\)$/, '') })
            : t('crop.choose')}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
