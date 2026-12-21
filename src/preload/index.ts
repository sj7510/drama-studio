import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/ipc-contract'
import type { DramaApi } from '../shared/ipc-contract'

const invoke = (channel: string, ...args: unknown[]): Promise<never> =>
  ipcRenderer.invoke(channel, ...args) as Promise<never>

const api: DramaApi = {
  projects: {
    list: (keyword) => invoke(IPC.projectsList, keyword),
    get: (id) => invoke(IPC.projectsGet, id),
    create: (input) => invoke(IPC.projectsCreate, input),
    update: (id, patch) => invoke(IPC.projectsUpdate, id, patch),
    softDelete: (id) => invoke(IPC.projectsSoftDelete, id),
    listTrash: () => invoke(IPC.projectsListTrash),
    restore: (id) => invoke(IPC.projectsRestore, id),
    purge: (id) => invoke(IPC.projectsPurge, id),
    appendEpisodes: (id, count) => invoke(IPC.projectsAppendEpisodes, id, count)
  },
  episodes: {
    updateStatus: (projectId, episodeNo, status) =>
      invoke(IPC.episodesUpdateStatus, projectId, episodeNo, status),
    updateOwner: (projectId, episodeNo, ownerId) =>
      invoke(IPC.episodesUpdateOwner, projectId, episodeNo, ownerId),
    batchUpdateOwner: (projectId, episodeNos, ownerId) =>
      invoke(IPC.episodesBatchUpdateOwner, projectId, episodeNos, ownerId)
  },
  tasks: {
    update: (projectId, taskKey, status) =>
      invoke(IPC.tasksUpdate, projectId, taskKey, status)
  },
  members: {
    list: () => invoke(IPC.membersList),
    create: (input) => invoke(IPC.membersCreate, input),
    update: (id, patch) => invoke(IPC.membersUpdate, id, patch),
    impact: (id) => invoke(IPC.membersImpact, id),
    delete: (id) => invoke(IPC.membersDelete, id)
  },
  dashboard: {
    summary: () => invoke(IPC.dashboardSummary)
  },
  system: {
    backup: () => invoke(IPC.systemBackup),
    openDataDir: () => invoke(IPC.systemOpenDataDir)
  }
}

contextBridge.exposeInMainWorld('api', api)
