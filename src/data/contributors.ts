// 提供貢獻者頁的團隊、社群成員與顯示資料。
export interface Contributor {
  id: string
  name: string
  role?: string
  description?: string
  contribution?: string
  contributions?: string[]
  imgURL?: string
  github?: string
}

export const coreTeam: Contributor[] = [
  {
    id: '1',
    name: 'Peter Cui',
    github: 'https://github.com/Jia-wei-cui',
    role: 'contributors.roles.projectManager',
    description: 'contributors.descriptions.projectManager',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-UPHFV4KF0-8263b8a8cfdc-512',
  },
  {
    id: '2',
    name: 'Joshua Yang',
    github: 'https://github.com/joshuay1',
    role: 'contributors.roles.processDesigner',
    description: 'contributors.descriptions.processDesigner',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U02E9C8B42U-21f68e5ff15c-512',
  },
  {
    id: '3',
    name: 'Bestian Tang',
    github: 'https://github.com/bestian',
    role: 'contributors.roles.techDirector',
    description: 'contributors.descriptions.techDirector',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U053N6CAQ-338c6ec3f9d7-512',
  },
  {
    id: '4',
    name: 'Tofus Wang',
    github: 'https://github.com/Tofuswang',
    role: 'contributors.roles.designer',
    description: 'contributors.descriptions.designer',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U01JXVDPS5R-5a1d6aace86d-512',
  },
  {
    id: '5',
    name: 'Shuyang Lin',
    github: 'https://github.com/shuyanglin',
    role: 'contributors.roles.designer',
    description: 'contributors.descriptions.designer',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U2PUXG69E-f59903ccf61f-512',
  },
  {
    id: '6',
    name: 'Terry Lin',
    github: 'https://github.com/Link1515',
    role: 'contributors.roles.fullStackDeveloper',
    description: 'contributors.descriptions.fullStackDeveloper',
    imgURL: 'https://www.gravatar.com/avatar/3be627a993a182ade60f7e3c9ed3ad2cf65f8263b7da57e10e5354d1ebab8110?s=320&r=g',
  },
]

// 原始資料
const rawCommunityContributors: Contributor[] = [
  {
    id: '1',
    name: 'Peter Cui',
    github: 'https://github.com/Jia-wei-cui',
    contribution: 'contributors.contributions.policyResearch',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-UPHFV4KF0-8263b8a8cfdc-512',
  },
  {
    id: '2',
    name: 'Peter Cui',
    github: 'https://github.com/Jia-wei-cui',
    contribution: 'contributors.contributions.eventPlanning',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-UPHFV4KF0-8263b8a8cfdc-512',
  },
  {
    id: '3',
    name: 'Joshua Yang',
    github: 'https://github.com/joshuay1',
    contribution: 'contributors.contributions.eventPlanning',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U02E9C8B42U-21f68e5ff15c-512',
  },
  {
    id: '4',
    name: 'Joshua Yang',
    github: 'https://github.com/joshuay1',
    contribution: 'contributors.contributions.policyResearch',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U02E9C8B42U-21f68e5ff15c-512',
  },
  {
    id: '5',
    name: 'Shuyang Lin',
    github: 'https://github.com/shuyanglin',
    contribution: 'contributors.contributions.contentManager',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U2PUXG69E-f59903ccf61f-512',
  },
  {
    id: '6',
    name: 'Shuyang Lin',
    github: 'https://github.com/shuyanglin',
    contribution: 'contributors.contributions.uiuxDesign',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U2PUXG69E-f59903ccf61f-512',
  },
  {
    id: '7',
    name: 'Shuyang Lin',
    github: 'https://github.com/shuyanglin',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U2PUXG69E-f59903ccf61f-512',
  },
  {
    id: '8',
    name: 'Peter Cui',
    github: 'https://github.com/Jia-wei-cui',
    contribution: 'contributors.contributions.contentManager',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-UPHFV4KF0-8263b8a8cfdc-512',
  },
  {
    id: '9',
    name: 'Tofus Wang',
    contribution: 'contributors.contributions.uiuxDesign',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U01JXVDPS5R-5a1d6aace86d-512',
  },
  {
    id: '10',
    name: 'Tofus Wang',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U01JXVDPS5R-5a1d6aace86d-512',
  },
  {
    id: '11',
    name: 'Joey Yu',
    contribution: 'contributors.contributions.uiuxDesign',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U0638P8FJ82-5ee2c8a9ae73-192',
  },
  {
    id: '12',
    name: 'Joey Yu',
    contribution: 'contributors.contributions.contentManager',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U0638P8FJ82-5ee2c8a9ae73-192',
  },
  {
    id: '26',
    name: 'Thompson Lin',
    contribution: 'contributors.contributions.uiuxDesign',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U01037G3FU6-f4c9239a73c1-192',
  },
  {
    id: '13',
    name: 'Tim',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U05BY0RLJM7-ab97abff7b44-512',
  },
  {
    id: '14',
    name: 'Anan',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U08U8MNTS0M-d68838168b5e-192',
  },
  {
    id: '24',
    name: '江左津',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U0ALW3F6Q4Q-df58faedfc18-512',
  },
  {
    id: '25',
    name: 'Sunny',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://avatars.githubusercontent.com/u/59366221?v=4',
  },
  {
    id: '15',
    name: 'Lynn',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://gravatar.com/avatar/8382706c9c06d5bb9ce60ed5453f4d27d31a4c155f25414690cca8fc53376046?s=256&r=g',
  },
  {
    id: '16',
    name: 'Terry Lin',
    github: 'https://github.com/Link1515',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://www.gravatar.com/avatar/3be627a993a182ade60f7e3c9ed3ad2cf65f8263b7da57e10e5354d1ebab8110?s=320&r=g',
  },
  {
    id: '17',
    name: 'Terry Lin',
    github: 'https://github.com/Link1515',
    contribution: 'contributors.contributions.backendDev',
    imgURL: 'https://www.gravatar.com/avatar/3be627a993a182ade60f7e3c9ed3ad2cf65f8263b7da57e10e5354d1ebab8110?s=320&r=g',
  },
  {
    id: '18',
    name: 'Bestian Tang',
    github: 'https://github.com/bestian',
    contribution: 'contributors.contributions.frontendDev',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U053N6CAQ-338c6ec3f9d7-512',
  },
  {
    id: '19',
    name: 'Bestian Tang',
    github: 'https://github.com/bestian',
    contribution: 'contributors.contributions.backendDev',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U053N6CAQ-338c6ec3f9d7-512',
  },
  { id: '20', name: 'Yi-Ting Lien', contribution: 'contributors.contributions.normal_participation' },
  {
    id: '21',
    name: 'Allison Ni',
    contribution: 'contributors.contributions.participation',
    imgURL: 'https://ca.slack-edge.com/T02G2SXKM-U08EWS1SA57-128a5175e7c8-512',
  },
  { id: '22', name: 'Nobody', contribution: 'contributors.contributions.dataAnalysis' },
  { id: '23', name: 'Nobody', contribution: 'contributors.contributions.translationSupport' },
]

// 合併相同貢獻者的函數
function mergeContributors(rawContributors: Contributor[]): Contributor[] {
  const contributorMap = new Map<string, Contributor>()

  rawContributors.forEach(contributor => {
    // 沒有頭像或名為Nobody的貢獻者不進行合併，保持獨立
    if (!contributor.imgURL || contributor.name === 'Nobody') {
      contributorMap.set(contributor.id, {
        ...contributor,
        contributions: contributor.contribution ? [contributor.contribution] : [],
      })
      return
    }

    const key = contributor.imgURL // 只使用頭像URL作為唯一鍵

    if (contributorMap.has(key)) {
      // 如果已存在，將貢獻項目加入陣列
      const existing = contributorMap.get(key)!
      if (contributor.contribution && !existing.contributions?.includes(contributor.contribution)) {
        existing.contributions = existing.contributions || []
        existing.contributions.push(contributor.contribution)
      }
    } else {
      // 如果不存在，創建新的貢獻者
      contributorMap.set(key, {
        ...contributor,
        contributions: contributor.contribution ? [contributor.contribution] : [],
      })
    }
  })

  return Array.from(contributorMap.values())
}

export const communityContributors: Contributor[] = mergeContributors(rawCommunityContributors)
