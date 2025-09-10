pipeline {
  agent any
 
  stages {
    stage('Example') {
      steps {
        script {
            echo "$ref"
            def ref = "$ref"
            def st = ref.split('/')
            def branch = st[st.size()-1]
            echo "$branch"
            git branch: "$branch" , credentialsId: 'gitlab-youngho', url: 'https://lab.ssafy.com/s13-bigdata-dist-sub1/S13P21A201.git'
        }
      }
    }
  }
}