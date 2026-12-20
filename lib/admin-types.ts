export type QuizRecord={year:number;subject:'maths'|'english';amount:number;correct:number;score:number;date:number;relaxed:boolean};
export type AdminActive={year:number;subject:'maths'|'english';amount:number;answered:number;visited:number;started:number};
export type LearnerRow={nickname:string;lastActivity:number;completed:number;correctTotal:number;stickers:number;latest:QuizRecord|null;active:AdminActive|null};
export type AdminOverview={learners:number;active24h:number;active7d:number;completed:number;inProgress:number};
export type AdminDashboard={overview:AdminOverview;learners:LearnerRow[];totalMatches:number;page:number;pageSize:number;generatedAt:number};
export type TopicProgress={year:number;subject:string;topic:string;attempted:number;correct:number;accuracy:number};
export type LearnerDetail=LearnerRow&{history:QuizRecord[];topics:TopicProgress[];recentAverage:number|null;recentGoalCount:number;bestRecent:number|null};
