import { supabase } from './supabase'

// Subscribes to all postgres changes on one table and returns a cleanup
// function that removes the channel. Change payloads still pass through Row
// Level Security: subscribers only receive rows their role can read.
export function onTableChange(channelName, table, onChange) {
  const channel = supabase
    .channel(channelName)
    .on('postgres_changes', { event: '*', schema: 'public', table }, onChange)
    .subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}
