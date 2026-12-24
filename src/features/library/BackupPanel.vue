<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { backupFileName, parseBackup, type Backup } from '../../domain/backup'
import { formatAgo, plural } from '../../domain/format'
import { backups, readLastExport, rememberExport } from '../../infrastructure/storage'

defineProps<{ pieceCount: number }>()
const emit = defineEmits<{ restored: [] }>()

const now = Date.now()
const lastExport = ref(readLastExport())
const error = ref('')
const picker = ref<HTMLInputElement | null>(null)
const confirmation = ref<HTMLDialogElement | null>(null)
const pending = shallowRef<Backup | null>(null)

async function save() {
  error.value = ''
  try {
    const backup = await backups.export()
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = backupFileName(new Date(backup.exportedAt))
    link.click()
    // Le téléchargement lit l'adresse après le clic : on la libère plus tard.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    rememberExport(backup.exportedAt)
    lastExport.value = backup.exportedAt
  } catch {
    error.value = "La sauvegarde n'a pas pu être créée. Réessaie."
  }
}

async function pick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  error.value = ''
  try {
    pending.value = parseBackup(await file.text())
    confirmation.value?.showModal()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Ce fichier est illisible.'
  } finally {
    input.value = '' // permet de choisir à nouveau le même fichier
  }
}

async function restore() {
  if (!pending.value) return
  confirmation.value?.close()
  try {
    await backups.restore(pending.value)
    emit('restored')
  } catch {
    error.value = "La restauration a échoué. Rien n'a été changé."
  }
}
</script>

<template>
  <section class="backup">
    <h2>Sauvegarde</h2>
    <p>
      Tes morceaux ne sont que sur cet appareil.
      {{ lastExport ? `Dernière sauvegarde ${formatAgo(lastExport, now)}.` : 'Aucune sauvegarde pour le moment.' }}
    </p>
    <div class="pair">
      <button type="button" class="btn outline" @click="save">Sauvegarder</button>
      <button type="button" class="btn outline" @click="picker?.click()">Restaurer</button>
    </div>
    <input ref="picker" type="file" accept=".json,application/json" hidden @change="pick" />
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <dialog ref="confirmation" aria-labelledby="restore-title">
      <h2 id="restore-title">Remplacer toutes tes données ?</h2>
      <p v-if="pending">
        Sauvegarde faite {{ formatAgo(pending.exportedAt, now) }} : {{ plural(pending.pieces.length, 'morceau', 'morceaux') }},
        {{ plural(pending.sessions.length, 'séance') }}.
      </p>
      <p>Ce qui est sur cet appareil ({{ plural(pieceCount, 'morceau', 'morceaux') }}) sera effacé définitivement.</p>
      <div class="choices">
        <button type="button" class="btn solid" @click="restore">Tout remplacer</button>
        <button type="button" class="btn outline" autofocus @click="confirmation?.close()">Annuler</button>
      </div>
    </dialog>
  </section>
</template>

<style scoped>
.backup { margin-top: 32px; }
.backup > h2 { font-size: 17px; line-height: 22px; font-weight: 600; }
p { margin-top: 4px; font-size: 15px; line-height: 21px; color: var(--day-muted); }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
.error { margin-top: 12px; padding: 10px 12px; border-radius: 6px; background: var(--ink); color: #fff; font-size: 16px; }
dialog p { margin-top: 8px; font-size: 17px; line-height: 24px; color: var(--ink); }
.choices { display: grid; gap: 8px; margin-top: 20px; }
</style>
