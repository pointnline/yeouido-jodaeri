'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Dashboard from '@/components/Dashboard';
import type { Client, Meal, Settings } from '@/lib/types';
import { DEFAULT_SLOT_CONFIG } from '@/lib/types';

export default function AppPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = '/login';
        return;
      }
      setUserId(user.id);

      const [cRes, mRes, sRes] = await Promise.all([
        supabase.from('clients').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('meals').select('*').eq('user_id', user.id).order('date', { ascending: false }),
        supabase.from('settings').select('*').eq('user_id', user.id).single(),
      ]);

      setClients((cRes.data || []) as Client[]);
      setMeals((mRes.data || []) as Meal[]);

      if (sRes.data) {
        setSettings(sRes.data as Settings);
      } else {
        const defaultSettings: Settings = {
          id: '',
          user_id: user.id,
          ics_url: '',
          default_cycle_days: 30,
          slot_config: DEFAULT_SLOT_CONFIG,
        };
        const { data } = await supabase.from('settings').insert({
          user_id: user.id,
        }).select().single();
        setSettings((data as Settings) || defaultSettings);
      }

      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f2f4f6] flex items-center justify-center">
        <div className="text-[#8b95a1] text-sm font-medium">불러오는 중...</div>
      </div>
    );
  }

  return (
    <Dashboard
      clients={clients}
      setClients={setClients}
      meals={meals}
      setMeals={setMeals}
      settings={settings!}
      setSettings={setSettings}
      userId={userId}
    />
  );
}
