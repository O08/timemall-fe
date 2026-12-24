<script setup lang="ts">
import { ref, computed } from 'vue';
import type { OasisAnnounce } from '../../../shared/types/oasis.types';
import OasisInvitation from './OasisInvitation.vue';
import OasisOptionSponsor from './OasisOptionSponsor.vue';
import OasisCollectAccount from './OasisCollectAccount.vue';
import OasisOptionJoin from './OasisOptionJoin.vue';
import OasisAdminWithdraw from './OasisAdminWithdraw.vue';
import ReportModal from '../../../shared/components/ReportModal.vue'; 
import { EnvWebsite } from '../../../shared/constants/tm.constant';


const props = defineProps<{
  oasis_id: string;
  brand_id?: string;
  oasis_announce: Partial<OasisAnnounce>;
}>();

const emit = defineEmits<{
  (e: 'follow-success'): void;
  (e: 'unfollow-success'): void;
}>();

const invitationRef = ref<InstanceType<typeof OasisInvitation> | null>(null);
const sponsorRef = ref<InstanceType<typeof OasisOptionSponsor> | null>(null);
const collectAccountRef = ref<InstanceType<typeof OasisCollectAccount> | null>(null);
const joinRef = ref<InstanceType<typeof OasisOptionJoin> | null>(null);
const adminWithdrawRef = ref<InstanceType<typeof OasisAdminWithdraw> | null>(null);

const currentDomain = window.location.hostname === 'localhost' ? EnvWebsite.LOCAL : EnvWebsite.PROD;
const reportModalVisible = ref(false);
const reportSceneUrl = computed(() => `${currentDomain}/rainbow/oasis/home?oasis_id=${props.oasis_id}`);


defineExpose({
  openReportModal: () => {
    reportModalVisible.value = true;
  },
  openInvitationModal: () => invitationRef.value?.openModal(),
  openSponsorModal: () => sponsorRef.value?.openModal(),
  openCollectAccountModal: () => collectAccountRef.value?.openModal(),
  openAdminWithdrawModal: () => adminWithdrawRef.value?.openModal(),
  followOasis: () => joinRef.value?.followOasis(),
  unfollowOasis: () => joinRef.value?.unfollowOasis()
});
</script>

<template>
  <OasisInvitation ref="invitationRef" :oasis_announce="oasis_announce" :oasis_id="oasis_id" />
  <OasisOptionSponsor ref="sponsorRef" :oasis_announce="oasis_announce" :oasis_id="oasis_id" />
  <OasisCollectAccount ref="collectAccountRef" :oasis_id="oasis_id" :current_user_brand_id="brand_id" />
  <OasisOptionJoin ref="joinRef"
    :oasis_announce="oasis_announce"
    :oasis_id="oasis_id"
    @follow-success="emit('follow-success')"
    @unfollow-success="emit('unfollow-success')"/>
  <OasisAdminWithdraw ref="adminWithdrawRef" :oasis_id="oasis_id" />
  <ReportModal v-model="reportModalVisible" scene="彩虹部落" :scene-url="reportSceneUrl"/>
  
</template>
